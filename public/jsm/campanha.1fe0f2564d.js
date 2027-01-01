(function () {
    "use strict";

    var L = window.SNP_L || function (text) { return text; };
    var qs = function (sel, root) { return (root || document).querySelector(sel); };
    var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var WA_URL = "https://wa.me/5519953248420";

    function getSession(key) {
        try { return sessionStorage.getItem(key); } catch (e) { return null; }
    }

    function setSession(key, val) {
        try { sessionStorage.setItem(key, val); } catch (e) { }
    }

    function removeSession(key) {
        try { sessionStorage.removeItem(key); } catch (e) { }
    }

    function getLocal(key) {
        try { return localStorage.getItem(key); } catch (e) { return getSession(key); }
    }

    function setLocal(key, val) {
        try { localStorage.setItem(key, val); } catch (e) { setSession(key, val); }
    }

    function removeLocal(key) {
        try { localStorage.removeItem(key); } catch (e) { }
        removeSession(key);
    }

    function pushDataLayer(event, extra) {
        if (window.dataLayer) {
            window.dataLayer.push(Object.assign({ event: event }, extra || {}));
        }
    }

    document.addEventListener("submit", function (ev) {
        if (ev.target && ev.target.matches && ev.target.matches(".js-form") && !ev.target.querySelector(":invalid")) {
            setSession("snp_lead", "1");
        }
    }, true);

    // Sticky Header Scroll Class
    var header = qs(".js-header");
    if (header) {
        var onHeaderScroll = function () { header.classList.toggle("rolou", window.scrollY > 40); };
        window.addEventListener("scroll", onHeaderScroll, { passive: true });
        onHeaderScroll();
    }

    // Bottom Floating Dock Visibility
    var dock = qs(".dock");
    var hero = qs(".js-hero") || qs(".js-hm3");
    var inputFocused = false;
    var dockObstructions = qsa("main form, .diag, #contato, .rodape, .op-planos, .js-sem-dock").filter(function (el) {
        return !el.closest("dialog");
    });

    function updateDock() {
        if (!dock) { return; }
        var moreMenuEl = qs("#menu-mais");
        if (moreMenuEl && moreMenuEl.classList.contains("on")) {
            dock.classList.remove("recolhida");
            return;
        }
        var threshold = hero ? 0.6 * hero.offsetHeight : 400;
        var vh = window.innerHeight;
        var overlaps = dockObstructions.some(function (el) {
            var r = el.getBoundingClientRect();
            return r.top < vh - 40 && r.bottom > 80;
        });
        dock.classList.toggle("recolhida", window.scrollY < threshold || overlaps || inputFocused);
    }

    document.addEventListener("focusin", function (ev) {
        if (ev.target && ev.target.matches && ev.target.matches("input, textarea, select")) {
            inputFocused = true;
            updateDock();
        }
    });
    document.addEventListener("focusout", function () {
        inputFocused = false;
        setTimeout(updateDock, 50);
    });
    window.addEventListener("scroll", updateDock, { passive: true });
    window.addEventListener("resize", updateDock);
    updateDock();

    // Campaign Modal (#cadastro)
    var campaignDialog = qs("#cadastro");
    if (campaignDialog) {
        qsa(".js-cadastro").forEach(function (btn) {
            btn.addEventListener("click", function () {
                if (!campaignDialog.open) {
                    if (campaignDialog.showModal) { campaignDialog.showModal(); } else { campaignDialog.setAttribute("open", ""); }
                    pushDataLayer("popup_campanha", { origem: "botao" });
                }
            });
        });
        var closeCampaignBtn = qs(".js-fechar-cadastro");
        if (closeCampaignBtn) {
            closeCampaignBtn.addEventListener("click", function () { campaignDialog.close(); });
        }
        campaignDialog.addEventListener("click", function (ev) {
            if (ev.target === campaignDialog) { campaignDialog.close(); }
        });
    }

    // =========================================================================
    // LIVE TWO-WAY WEBSITE CHAT CONNECTED TO /api/chat/* AND /admin/atendimento
    // =========================================================================
    var chatRoot = qs(".js-chat");
    var chatPanel = qs(".js-chat-painel");
    var chatToggleBtn = qs(".js-chat-btn");
    var chatMessagesEl = qs(".js-chat-msgs");
    var chatOptionsEl = qs(".js-chat-opcoes");
    var chatForm = qs(".js-chat-form");
    var chatInput = qs("#chat-campo");
    var chatInvite = qs(".js-chat-convite");

    if (chatRoot && chatPanel && chatToggleBtn && chatMessagesEl && chatOptionsEl && chatForm && chatInput) {
        var chatStarted = false;
        var currentStep = null;
        var visitorData = {};
        var liveSession = null;
        var pollTimer = null;
        var renderedMsgIds = {};
        var isSendingLiveMessage = false;
        var closedHandled = false;

        var CHAT_TTL_MS = 24 * 60 * 60 * 1000;
        var draftMessages = [];

        function isFreshRecord(rec) {
            if (!rec || typeof rec !== "object") { return false; }
            if (!rec.updatedAt) { return true; }
            return (Date.now() - Number(rec.updatedAt)) < CHAT_TTL_MS;
        }

        function clearChatDraft() {
            draftMessages = [];
            removeLocal("gt_chat_draft");
        }

        function saveChatDraft() {
            if (liveSession && liveSession.token) { return; }
            if (closedHandled || draftMessages.length === 0) { return; }
            try {
                setLocal("gt_chat_draft", JSON.stringify({
                    messages: draftMessages.slice(-40),
                    visitorData: visitorData,
                    updatedAt: Date.now()
                }));
            } catch (e) { }
        }

        function loadChatDraft() {
            try {
                var raw = getLocal("gt_chat_draft");
                if (!raw) { return null; }
                var parsed = JSON.parse(raw);
                if (!isFreshRecord(parsed) || !Array.isArray(parsed.messages) || parsed.messages.length === 0) {
                    removeLocal("gt_chat_draft");
                    return null;
                }
                return parsed;
            } catch (e) {
                return null;
            }
        }

        try {
            var storedSession = getLocal("gt_chat_session") || getSession("gt_chat_session");
            if (storedSession) {
                var parsedSession = JSON.parse(storedSession);
                if (parsedSession && parsedSession.token && isFreshRecord(parsedSession)) {
                    liveSession = parsedSession;
                    setLocal("gt_chat_session", JSON.stringify(Object.assign({}, liveSession, { updatedAt: liveSession.updatedAt || Date.now() })));
                } else {
                    removeLocal("gt_chat_session");
                }
            }
        } catch (e) {
            liveSession = null;
        }

        function saveLiveSession() {
            if (liveSession) {
                liveSession.updatedAt = Date.now();
                setLocal("gt_chat_session", JSON.stringify(liveSession));
                clearChatDraft();
            }
        }

        function stopPollingLiveMessages() {
            if (pollTimer) {
                clearTimeout(pollTimer);
                pollTimer = null;
            }
        }

        function handleClosedConversation(noticeText) {
            stopPollingLiveMessages();
            chatForm.hidden = true;
            currentStep = null;
            if (!closedHandled) {
                closedHandled = true;
                appendBotBubbleInstant(noticeText || L("Este atendimento foi encerrado pela equipe. Você pode iniciar uma nova conversa ou falar no WhatsApp."));
            }
            renderOptions([
                {
                    texto: L("Iniciar nova conversa"),
                    silent: true,
                    acao: function () {
                        removeLocal("gt_chat_session");
                        clearChatDraft();
                        setSession("gt_chat_open", "0");
                        liveSession = null;
                        renderedMsgIds = {};
                        closedHandled = false;
                        stopPollingLiveMessages();
                        chatMessagesEl.innerHTML = "";
                        chatStarted = false;
                        openChat();
                    }
                },
                { texto: L("Falar no WhatsApp"), link: WA_URL }
            ]);
        }

        function scrollChatBottom() {
            chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
        }

        function appendUserBubble(text, msgId, skipDraft) {
            if (msgId && renderedMsgIds[msgId]) { return; }
            if (msgId) { renderedMsgIds[msgId] = true; }
            var el = document.createElement("div");
            el.className = "msg-eu";
            el.textContent = text;
            chatMessagesEl.appendChild(el);
            if (!skipDraft && (!liveSession || !liveSession.token)) {
                draftMessages.push({ role: "eu", text: String(text || "") });
                saveChatDraft();
            }
            scrollChatBottom();
        }

        function appendBotBubbleInstant(text, msgId, skipDraft, senderLabel) {
            if (msgId && renderedMsgIds[msgId]) { return; }
            if (msgId) { renderedMsgIds[msgId] = true; }
            var rawText = String(text || "");
            var label = senderLabel ? String(senderLabel).trim() : "";
            if (!label) {
                var prefMatch = rawText.match(/^(Assistente IA GundjaTech|Equipe GundjaTech|Atendimento GundjaTech):\s*/i);
                if (prefMatch) {
                    label = prefMatch[1];
                    rawText = rawText.slice(prefMatch[0].length);
                }
            }
            var el = document.createElement("div");
            el.className = "msg-bot";
            if (label) {
                var sEl = document.createElement("span");
                sEl.className = "msg-sender";
                sEl.textContent = label;
                el.appendChild(sEl);
            }
            var tEl = document.createElement("span");
            tEl.className = "msg-txt";
            tEl.textContent = rawText;
            el.appendChild(tEl);
            chatMessagesEl.appendChild(el);
            if (!skipDraft && (!liveSession || !liveSession.token)) {
                draftMessages.push({ role: "bot", text: String(text || "") });
                saveChatDraft();
            }
            scrollChatBottom();
        }

        function sendBotMessages(messages, done) {
            var queue = [].concat(messages);
            (function next() {
                if (queue.length === 0) {
                    if (done) { done(); }
                    return;
                }
                var typing = document.createElement("div");
                typing.className = "msg-digitando";
                typing.innerHTML = "<i></i><i></i><i></i>";
                chatMessagesEl.appendChild(typing);
                scrollChatBottom();
                setTimeout(function () {
                    typing.remove();
                    appendBotBubbleInstant(queue.shift());
                    next();
                }, reducedMotion ? 120 : 520);
            })();
        }

        function enableFreeTextInput() {
            if (closedHandled) { return; }
            if (!currentStep || currentStep.tipo === "livre") {
                currentStep = { tipo: "livre" };
                chatForm.hidden = false;
                chatInput.disabled = false;
                chatInput.type = "text";
                chatInput.placeholder = L("Digite sua mensagem...");
            }
        }

        function renderOptions(options) {
            chatOptionsEl.innerHTML = "";
            options.forEach(function (opt) {
                var btn;
                if (opt.link) {
                    btn = document.createElement("a");
                    btn.href = opt.link;
                    btn.target = opt.sameTab ? "_self" : "_blank";
                    if (!opt.sameTab) { btn.rel = "noopener"; }
                } else {
                    btn = document.createElement("button");
                    btn.type = "button";
                }
                btn.textContent = opt.texto;
                btn.addEventListener("click", function () {
                    if (opt.link) {
                        pushDataLayer("chat_whatsapp");
                    } else {
                        visitorData.escolhas = (visitorData.escolhas || []).concat([opt.texto]);
                        chatOptionsEl.innerHTML = "";
                        if (!opt.silent) { appendUserBubble(opt.texto); }
                        opt.acao();
                    }
                });
                chatOptionsEl.appendChild(btn);
            });
            enableFreeTextInput();
        }

        function askInput(prompts, type, callback) {
            sendBotMessages(prompts, function () {
                currentStep = { tipo: type, depois: callback };
                chatForm.hidden = false;
                chatInput.disabled = false;
                chatInput.readOnly = false;
                chatInput.type = type === "tel" ? "tel" : (type === "email" ? "email" : "text");
                chatInput.placeholder = L(
                    type === "tel" ? "(11) 90000-0000"
                        : (type === "email" ? "seu@empresa.com.br" : "Digite aqui...")
                );
                chatInput.focus();
            });
        }

        function enableLiveChatInput() {
            currentStep = { tipo: "live" };
            chatForm.hidden = false;
            chatInput.disabled = false;
            chatInput.readOnly = false;
            chatInput.type = "text";
            chatInput.placeholder = L("Digite sua mensagem...");
        }

        chatForm.addEventListener("click", function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest("button")) { return; }
            chatInput.disabled = false;
            chatInput.readOnly = false;
            chatInput.focus();
        });

        function startPollingLiveMessages() {
            stopPollingLiveMessages();
            if (!liveSession || !liveSession.token || closedHandled) { return; }

            var scheduleNext = function () {
                if (!liveSession || !liveSession.token || closedHandled) { return; }
                pollTimer = setTimeout(pollOnce, 5000);
            };

            var pollOnce = function () {
                if (!liveSession || !liveSession.token || closedHandled) { return; }
                if (isSendingLiveMessage) {
                    scheduleNext();
                    return;
                }
                var url = "/api/chat/messages?token=" + encodeURIComponent(liveSession.token) + "&after_id=" + (liveSession.lastId || 0);
                fetch(url, {
                    headers: { "Accept": "application/json", "X-Requested-With": "XMLHttpRequest" }
                })
                    .then(function (r) { return r.ok ? r.json() : null; })
                    .then(function (data) {
                        if (!data || !data.ok || !Array.isArray(data.messages)) { return; }
                        data.messages.forEach(function (msg) {
                            if (msg.id > (liveSession.lastId || 0)) {
                                liveSession.lastId = msg.id;
                            }
                            if (msg.sender_type === "staff") {
                                appendBotBubbleInstant(msg.message, msg.id, false, msg.sender_name || "Equipe GundjaTech");
                            } else if (!isSendingLiveMessage) {
                                appendUserBubble(msg.message, msg.id);
                            }
                        });
                        saveLiveSession();

                        if (data.status === "closed") {
                            handleClosedConversation();
                        }
                    })
                    .catch(function () { })
                    .then(function () {
                        scheduleNext();
                    });
            };

            scheduleNext();
        }

        function restoreExistingLiveSession() {
            if (!liveSession || !liveSession.token) { return false; }
            chatStarted = true;
            closedHandled = false;
            chatMessagesEl.innerHTML = "";
            renderedMsgIds = {};

            appendBotBubbleInstant(L("Atendimento conectado à equipe GundjaTech em tempo real."));
            enableLiveChatInput();

            fetch("/api/chat/messages?token=" + encodeURIComponent(liveSession.token), {
                headers: { "Accept": "application/json", "X-Requested-With": "XMLHttpRequest" }
            })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (data) {
                    if (!data || !data.ok) {
                        removeLocal("gt_chat_session");
                        liveSession = null;
                        chatMessagesEl.innerHTML = "";
                        chatStarted = false;
                        openChat();
                        return;
                    }
                    (data.messages || []).forEach(function (msg) {
                        if (msg.id > (liveSession.lastId || 0)) {
                            liveSession.lastId = msg.id;
                        }
                        if (msg.sender_type === "staff") {
                            appendBotBubbleInstant(msg.message, msg.id, false, msg.sender_name || "Equipe GundjaTech");
                        } else {
                            appendUserBubble(msg.message, msg.id);
                        }
                    });
                    saveLiveSession();
                    if (data.status === "closed") {
                        handleClosedConversation();
                    } else {
                        startPollingLiveMessages();
                    }
                })
                .catch(function () {
                    startPollingLiveMessages();
                });

            return true;
        }

        var isSecurityTheme = document.body.dataset.tema === "seguranca";
        var isErpTheme = document.body.dataset.tema === "erp";
        var copy = isErpTheme ? {
            oferta: L("Ótimo! Vamos identificar os módulos ideais do Negomil ERP (V7.1) para o seu setor e preparar uma proposta sob consulta."),
            fim: L("Atendimento conectado! Nossa coordenação técnica de Negomil ERP já recebeu sua mensagem e pode responder por aqui em tempo real."),
            whats: L("Olá! Sou {n} e quero uma proposta (Sob consulta) para o Negomil ERP."),
            ola: L("Quer ativar o Negomil ERP ou tirar dúvidas sobre os 9 módulos?"),
            op1: L("Quero proposta Negomil ERP"),
            op2: L("Dúvidas sobre módulos / AGT"),
            preco: [
                L("Todos os planos do Negomil ERP são sob consulta, conforme os módulos escolhidos, número de utilizadores, formação e suporte."),
                L("Quer informar seu setor para receber orientação agora ou falar no WhatsApp Angola (+244 935 229 296)?")
            ],
            ver: "modulos",
            verTxt: L("Ver os 9 módulos")
        } : isSecurityTheme ? {
            oferta: L("Ótimo! Um especialista analisa a segurança do seu site e mostra o que corrigir primeiro, sem custo."),
            fim: L("Atendimento conectado! Um especialista em segurança da GundjaTech já recebeu sua conversa no painel e pode responder por aqui mesmo."),
            whats: L("Olá! Sou {n} e quero o diagnóstico de segurança do meu site."),
            ola: L("Precisa de ajuda com a segurança do seu site?"),
            op1: L("Quero o diagnóstico grátis"),
            op2: L("Meu site foi invadido"),
            preco: [
                L("Depende do número de sites e do nível de monitoramento."),
                L("Primeiro fazemos o diagnóstico gratuito e você recebe uma proposta fechada. Quer começar por ele?")
            ],
            ver: "camadas",
            verTxt: L("Ver como protegemos")
        } : {
            oferta: L("Ótimo! Um especialista analisa o seu projeto e mostra o que mudar para gerar mais clientes."),
            fim: L("Atendimento conectado! Nossa equipe já recebeu sua mensagem no painel e pode responder por aqui em tempo real."),
            whats: L("Olá! Sou {n} e quero falar sobre meu projeto com a GundjaTech."),
            ola: L("Precisa de ajuda com o site ou sistema da sua empresa?"),
            op1: L("Quero um site novo"),
            op2: L("Quero refazer meu site"),
            preco: [
                L("Depende do escopo: número de páginas, integrações e funcionalidades."),
                L("Você recebe uma proposta fechada, com prazo e valor em contrato. Quer começar pela análise do seu projeto?")
            ],
            ver: "projetos",
            verTxt: L("Ver projetos")
        };

        function scrollToTargetSection() {
            var target = document.getElementById(copy.ver);
            var destUrl = isErpTheme
                ? "/negomil-erp#modulos"
                : (isSecurityTheme ? "/ciberseguranca#camadas" : "/portfolio");
            var waTarget = isErpTheme
                ? "https://wa.me/244935229296?text=" + encodeURIComponent("Olá equipe GundjaTech! Gostaria de saber mais sobre o Negomil ERP.")
                : WA_URL;

            if (target) {
                target.scrollIntoView({ behavior: "smooth" });
                var feedbackMsg = isErpTheme
                    ? L("Rolei a página até os 9 módulos do Negomil ERP! Pode marcar os módulos desejados na página ou continuar conversando comigo por aqui.")
                    : isSecurityTheme
                        ? L("Rolei a página até as 5 camadas de proteção! Pode continuar tirando suas dúvidas por aqui.")
                        : L("Rolei a página até os nossos projetos em destaque (KLASSE, Instituto Paraíso do Saber, Cotech, Laurinita e RACHI)! Pode abrir o portfólio completo ou continuar conversando comigo por aqui.");
                sendBotMessages([feedbackMsg], function () {
                    var opts = isErpTheme
                        ? [
                            { texto: L("Solicitar proposta Negomil ERP"), link: "/solicitar-servico?servico=negomil-erp&origem=Chat", sameTab: true },
                            { texto: L("WhatsApp Angola (+244 935 229 296)"), link: waTarget }
                        ]
                        : [
                            { texto: L("Abrir Portfólio completo"), link: "/portfolio", sameTab: true },
                            { texto: L("Conhecer Negomil ERP"), link: "/negomil-erp", sameTab: true },
                            { texto: L("Falar no WhatsApp"), link: waTarget }
                        ];
                    renderOptions(opts);
                    if (liveSession && liveSession.token) {
                        enableLiveChatInput();
                    }
                });
                return;
            }
            window.location.href = destUrl;
        }

        function startEmergencyFlow() {
            sendBotMessages([
                L("Vamos resolver isso agora."),
                L("Chama a gente no WhatsApp que um especialista entra no caso imediatamente ou deixe seu contato aqui.")
            ], function () {
                renderOptions([
                    { texto: L("Chamar no WhatsApp agora"), link: WA_URL + "?text=" + encodeURIComponent(L("URGENTE: meu site foi invadido e preciso de ajuda.")) },
                    { texto: L("Atendimento ao vivo aqui"), acao: startLeadCaptureFlow }
                ]);
            });
        }

        function getAuthUser() {
            if (window.GT_AUTH_USER && window.GT_AUTH_USER.name) {
                return window.GT_AUTH_USER;
            }
            var authEl = document.querySelector(".gt-pub-user");
            if (authEl) {
                var nameEl = authEl.querySelector(".gt-pub-user-name");
                var emailEl = authEl.querySelector(".gt-pub-user-email");
                var name = authEl.dataset.userName || (nameEl ? nameEl.textContent.trim() : "");
                var email = authEl.dataset.userEmail || (emailEl ? emailEl.textContent.trim() : "");
                var phone = authEl.dataset.userPhone || "";
                if (name) {
                    return { name: name, email: email, phone: phone };
                }
            }
            return null;
        }

        function proceedToConnectChat(phone) {
            visitorData.tel = phone || visitorData.tel || "";
            setSession("snp_lead", "1");

            var isCorp = !/@(gmail|googlemail|hotmail|outlook|live|msn|yahoo|ymail|icloud|me|bol|uol|terra|ig|globo|aol|proton|protonmail|zoho)\./i.test(visitorData.email);
            setSession("snp_wq_dados", JSON.stringify({
                nome: visitorData.nomeCompleto,
                email: visitorData.email,
                telefone: visitorData.tel,
                empresa: "",
                site: "",
                origem: "chat"
            }));
            setSession("snp_wq", JSON.stringify(isCorp ? "Q" : "F"));

            var choicesSummary = (visitorData.escolhas || []).join(" > ") || L("Atendimento Online");
            var initialMsg = visitorData.mensagemLivre
                ? visitorData.mensagemLivre
                : (L("Interesse informado no chat: ") + choicesSummary);

            var pendingTyping = document.createElement("div");
            pendingTyping.className = "msg-digitando";
            pendingTyping.innerHTML = "<i></i><i></i><i></i>";
            chatMessagesEl.appendChild(pendingTyping);
            scrollChatBottom();

            fetch("/api/chat/start", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "X-Requested-With": "XMLHttpRequest"
                },
                body: JSON.stringify({
                    nome: visitorData.nomeCompleto || visitorData.nome,
                    email: visitorData.email,
                    telefone: visitorData.tel,
                    assunto: choicesSummary,
                    mensagem: initialMsg,
                    tema: isErpTheme ? "erp" : (isSecurityTheme ? "seguranca" : "geral")
                })
            })
                .then(function (resp) {
                    return resp.json().catch(function () { return { ok: false }; }).then(function (parsed) {
                        return resp.ok ? parsed : { ok: false };
                    });
                })
                .then(function (data) {
                    pendingTyping.remove();
                    if (!data || !data.ok || !data.visitor_token) {
                        sendBotMessages([L("Houve uma instabilidade ao conectar o chat agora. Tente enviar novamente ou fale direto no WhatsApp.")], function () {
                            renderOptions([
                                { texto: L("Tentar conectar novamente"), acao: startLeadCaptureFlow },
                                { texto: L("Falar agora no WhatsApp"), link: WA_URL + "?text=" + encodeURIComponent(copy.whats.replace("{n}", visitorData.nome)) }
                            ]);
                        });
                        return;
                    }

                    var lastId = 0;
                    var aiMsgId = data.ai_reply ? data.ai_reply.id : null;
                    (data.messages || []).forEach(function (m) {
                        if (m.id !== aiMsgId) {
                            renderedMsgIds[m.id] = true;
                        }
                        if (m.id > lastId) { lastId = m.id; }
                    });
                    closedHandled = false;
                    liveSession = {
                        token: data.visitor_token,
                        conversationId: data.conversation_id,
                        protocol: data.protocol || null,
                        lastId: lastId
                    };
                    saveLiveSession();

                    var confirmLines = [];
                    if (data.request_created && data.protocol) {
                        confirmLines.push(L("Atendimento conectado! Protocolo: ") + data.protocol + ".");
                    } else {
                        confirmLines.push(copy.fim);
                    }
                    if (data.ai_reply && data.ai_reply.message) {
                        renderedMsgIds[data.ai_reply.id] = true;
                        confirmLines.push(data.ai_reply.message);
                    } else {
                        confirmLines.push(L("Nossa equipe já recebeu sua mensagem no painel. Pode enviar mais detalhes abaixo!"));
                    }
                    startPollingLiveMessages();

                    sendBotMessages(confirmLines, function () {
                        enableLiveChatInput();
                        renderOptions([
                            { texto: L("Falar agora no WhatsApp"), link: WA_URL + "?text=" + encodeURIComponent(copy.whats.replace("{n}", visitorData.nome)) },
                            { texto: copy.verTxt, acao: function () { scrollToTargetSection(); } }
                        ]);
                    });
                })
                .catch(function () {
                    pendingTyping.remove();
                    sendBotMessages([L("Sem conexão no momento. Tente novamente ou chame diretamente no WhatsApp.")], function () {
                        renderOptions([
                            { texto: L("Falar agora no WhatsApp"), link: WA_URL + "?text=" + encodeURIComponent(copy.whats.replace("{n}", visitorData.nome)) }
                        ]);
                    });
                });
        }

        function startLeadCaptureFlow(fromFreeText) {
            var authUser = getAuthUser();

            if (authUser && authUser.name) {
                visitorData.nomeCompleto = authUser.name;
                visitorData.nome = authUser.name.split(" ")[0];
                if (authUser.email) { visitorData.email = authUser.email.toLowerCase(); }
                if (authUser.phone) { visitorData.tel = authUser.phone; }

                var introAck = fromFreeText === true
                    ? (L("Perfeito, ") + visitorData.nome + L("! Recebi sua mensagem."))
                    : copy.oferta;

                if (visitorData.tel && visitorData.email) {
                    sendBotMessages([introAck, L("Conectando seu atendimento em tempo real com nossa equipe...")], function () {
                        proceedToConnectChat(visitorData.tel);
                    });
                    return;
                }

                if (visitorData.email) {
                    askInput([introAck, L("Prazer em te ver por aqui, ") + visitorData.nome + L("! Qual é o seu WhatsApp com DDD para conectarmos seu atendimento?")], "tel", function (phone) {
                        proceedToConnectChat(phone);
                    });
                    return;
                }

                askInput([introAck, L("Prazer em te ver por aqui, ") + visitorData.nome + L("! Qual é o seu e-mail corporativo?")], "email", function (email) {
                    visitorData.email = email.toLowerCase();
                    askInput(L("Obrigado! E qual é o seu WhatsApp com DDD?"), "tel", function (phone) {
                        proceedToConnectChat(phone);
                    });
                });
                return;
            }

            var introPrompts = fromFreeText === true
                ? [L("Perfeito, recebi sua mensagem! Para conectarmos seu atendimento em tempo real, como posso te chamar?")]
                : [copy.oferta, L("Como posso te chamar?")];

            askInput(introPrompts, "texto", function (fullName) {
                visitorData.nomeCompleto = fullName;
                visitorData.nome = fullName.split(" ")[0];

                askInput(L("Prazer, ") + visitorData.nome + L("! Qual é o seu e-mail? De preferência o da empresa."), "email", function (email) {
                    visitorData.email = email.toLowerCase();

                    askInput(L("Obrigado! E qual é o seu WhatsApp com DDD?"), "tel", function (phone) {
                        proceedToConnectChat(phone);
                    });
                });
            });
        }

        chatForm.addEventListener("submit", function (ev) {
            ev.preventDefault();
            var value = chatInput.value.trim();
            if (!value || closedHandled) { return; }

            if (!currentStep || currentStep.tipo === "livre") {
                chatInput.value = "";
                chatOptionsEl.innerHTML = "";
                appendUserBubble(value);
                visitorData.escolhas = (visitorData.escolhas || []).concat([value]);
                visitorData.mensagemLivre = value;

                var protoMatch = value.match(/\b((?:GNDJ|CHAT|CNT|WPP)-\d{8}-[A-Z0-9]{4})\b/i);
                if (protoMatch || /protocolo|acompanhar\s+solicita/i.test(value)) {
                    var protoCode = protoMatch ? protoMatch[1].toUpperCase() : "";
                    var trackHref = "/acompanhar-solicitacao" + (protoCode ? "?protocol=" + encodeURIComponent(protoCode) : "");
                    sendBotMessages([
                        protoCode
                            ? L("Localizei o código ") + protoCode + L("! Você pode consultar o status completo agora ou continuar falando com nossa equipe por aqui.")
                            : L("Você pode consultar seu protocolo em tempo real na página de rastreamento ou continuar o atendimento com nossa equipe por aqui.")
                    ], function () {
                        renderOptions([
                            { texto: protoCode ? (L("Consultar ") + protoCode + " →") : L("Consultar protocolo agora →"), link: trackHref, sameTab: true },
                            { texto: L("Continuar atendimento no chat"), acao: function () { startLeadCaptureFlow(true); } },
                            { texto: L("Falar no WhatsApp"), link: WA_URL }
                        ]);
                    });
                    return;
                }

                startLeadCaptureFlow(true);
                return;
            }

            if (currentStep.tipo === "live") {
                if (!liveSession || !liveSession.token || isSendingLiveMessage) { return; }
                isSendingLiveMessage = true;
                chatInput.value = "";
                appendUserBubble(value);

                var replyTyping = document.createElement("div");
                replyTyping.className = "msg-digitando";
                replyTyping.innerHTML = "<i></i><i></i><i></i>";
                chatMessagesEl.appendChild(replyTyping);
                scrollChatBottom();

                fetch("/api/chat/message", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "X-Requested-With": "XMLHttpRequest"
                    },
                    body: JSON.stringify({
                        visitor_token: liveSession.token,
                        message: value
                    })
                })
                    .then(function (resp) {
                        return resp.json().catch(function () { return { ok: false }; }).then(function (parsed) {
                            return { httpStatus: resp.status, ok: resp.ok, body: parsed };
                        });
                    })
                    .then(function (result) {
                        replyTyping.remove();
                        isSendingLiveMessage = false;

                        var data = result.body;
                        if (result.httpStatus === 409 || (data && data.status === "closed")) {
                            handleClosedConversation(data && data.message ? data.message : null);
                            return;
                        }

                        chatInput.focus();
                        if (result.ok && data && data.ok && data.message) {
                            renderedMsgIds[data.message.id] = true;
                            if (data.message.id > (liveSession.lastId || 0)) {
                                liveSession.lastId = data.message.id;
                            }
                            if (data.ai_reply && data.ai_reply.message) {
                                if (data.ai_reply.id > (liveSession.lastId || 0)) {
                                    liveSession.lastId = data.ai_reply.id;
                                }
                                appendBotBubbleInstant(data.ai_reply.message, data.ai_reply.id, false, data.ai_reply.sender_name || "Assistente IA GundjaTech");
                            }
                            saveLiveSession();
                        } else {
                            appendBotBubbleInstant(L("Não foi possível enviar sua mensagem. Tente novamente."));
                        }
                    })
                    .catch(function () {
                        replyTyping.remove();
                        isSendingLiveMessage = false;
                        appendBotBubbleInstant(L("Sem conexão no momento. Tente novamente ou chame no WhatsApp."));
                    });
                return;
            }

            if (currentStep.tipo === "tel") {
                var minDigits = document.documentElement.lang === "pt-PT" ? 9 : 10;
                if (value.replace(/\D/g, "").length < minDigits) {
                    sendBotMessages(L("Confere o número pra mim? Preciso do DDD e do telefone."));
                    return;
                }
            }

            if (currentStep.tipo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
                sendBotMessages(L("Confere o e-mail pra mim? Ele é obrigatório para continuarmos."));
                return;
            }

            appendUserBubble(value);
            chatInput.value = "";
            chatForm.hidden = true;
            var nextAction = currentStep.depois;
            currentStep = null;
            nextAction(value);
        });

        function restoreChatDraft() {
            var draft = loadChatDraft();
            if (!draft) { return false; }
            chatStarted = true;
            closedHandled = false;
            visitorData = draft.visitorData || {};
            draftMessages = draft.messages.slice(-40);
            chatMessagesEl.innerHTML = "";
            draftMessages.forEach(function (item) {
                if (item.role === "eu") {
                    appendUserBubble(item.text, null, true);
                } else {
                    appendBotBubbleInstant(item.text, null, true);
                }
            });
            enableFreeTextInput();
            renderOptions([
                { texto: L("Continuar atendimento"), acao: function () { startLeadCaptureFlow(true); } },
                { texto: L("Falar no WhatsApp"), link: WA_URL }
            ]);
            return true;
        }

        function openChat() {
            chatRoot.classList.add("aberto");
            document.documentElement.classList.add("gt-chat-aberto");
            chatPanel.hidden = false;
            setSession("gt_chat_open", "1");
            if (chatInvite) { chatInvite.classList.remove("on"); }
            chatToggleBtn.setAttribute("aria-expanded", "true");
            chatToggleBtn.setAttribute("aria-label", "Fechar chat");
            setSession("snp_convite", "1");

            if (!chatStarted) {
                if (restoreExistingLiveSession()) { return; }
                if (restoreChatDraft()) { return; }
                chatStarted = true;
                enableFreeTextInput();
                pushDataLayer("chat_aberto");
                var authUser = getAuthUser();
                var greeting = authUser && authUser.name
                    ? (L("Oi, ") + (authUser.name.split(" ")[0]) + L("! Aqui é da GundjaTech."))
                    : L("Oi! Aqui é da GundjaTech.");
                sendBotMessages([greeting, copy.ola], function () {
                    renderOptions([
                        { texto: copy.op1, acao: startLeadCaptureFlow },
                        { texto: copy.op2, acao: isSecurityTheme ? startEmergencyFlow : startLeadCaptureFlow },
                        {
                            texto: L("Quanto custa?"),
                            acao: function () {
                                sendBotMessages(copy.preco, function () {
                                    renderOptions([
                                        { texto: L("Sim, quero falar com um especialista"), acao: startLeadCaptureFlow },
                                        { texto: L("Falar no WhatsApp"), link: WA_URL }
                                    ]);
                                });
                            }
                        },
                        {
                            texto: L("Só estou olhando"),
                            acao: function () {
                                sendBotMessages(L("Fica à vontade! Se precisar, é só chamar por aqui."), function () {
                                    renderOptions([
                                        { texto: copy.verTxt, acao: scrollToTargetSection },
                                        { texto: L("Iniciar atendimento"), acao: startLeadCaptureFlow }
                                    ]);
                                });
                            }
                        }
                    ]);
                });
            }
        }

        function closeChat() {
            chatRoot.classList.remove("aberto");
            document.documentElement.classList.remove("gt-chat-aberto");
            chatPanel.hidden = true;
            setSession("gt_chat_open", "0");
            chatToggleBtn.setAttribute("aria-expanded", "false");
            chatToggleBtn.setAttribute("aria-label", "Abrir chat");
        }

        chatToggleBtn.addEventListener("click", function () {
            if (chatRoot.classList.contains("aberto")) { closeChat(); } else { openChat(); }
        });
        qsa(".js-abre-chat").forEach(function (el) {
            el.addEventListener("click", function () {
                if (!chatRoot.classList.contains("aberto")) { openChat(); }
            });
        });
        var chatCloseBtn = qs(".js-chat-fecha");
        if (chatCloseBtn) {
            chatCloseBtn.addEventListener("click", closeChat);
            var chatHeaderEl = chatCloseBtn.parentElement;
            if (chatHeaderEl && !qs(".js-chat-nova", chatHeaderEl)) {
                var resetBtn = document.createElement("button");
                resetBtn.type = "button";
                resetBtn.className = "chat-nova js-chat-nova";
                resetBtn.setAttribute("aria-label", L("Nova conversa"));
                resetBtn.setAttribute("title", L("Iniciar nova conversa"));
                resetBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
                resetBtn.addEventListener("click", function () {
                    removeLocal("gt_chat_session");
                    clearChatDraft();
                    liveSession = null;
                    renderedMsgIds = {};
                    closedHandled = false;
                    stopPollingLiveMessages();
                    chatMessagesEl.innerHTML = "";
                    chatOptionsEl.innerHTML = "";
                    chatStarted = false;
                    openChat();
                });
                chatHeaderEl.insertBefore(resetBtn, chatCloseBtn);
            }
        }
        chatRoot.addEventListener("click", function (ev) {
            if (chatRoot.classList.contains("aberto") && ev.target === chatRoot) {
                closeChat();
            }
        });
        if (chatInvite) {
            chatInvite.addEventListener("click", function (ev) {
                if (!ev.target.closest(".js-convite-fecha")) { openChat(); }
            });
            var inviteCloseBtn = qs(".js-convite-fecha");
            if (inviteCloseBtn) {
                inviteCloseBtn.addEventListener("click", function () {
                    chatInvite.classList.remove("on");
                    setSession("snp_convite", "1");
                });
            }
            if (getSession("snp_convite") !== "1") {
                setTimeout(function () {
                    if (!chatRoot.classList.contains("aberto") && !document.querySelector("dialog[open]")) {
                        chatInvite.classList.add("on");
                    }
                }, 6000);
            }
        }
        document.addEventListener("keydown", function (ev) {
            if (ev.key === "Escape" && chatRoot.classList.contains("aberto")) { closeChat(); }
        });

        // No desktop, reabre automaticamente se o visitante estava com conversa ativa/aberta ao trocar de página
        if (window.innerWidth > 760 && getSession("gt_chat_open") === "1" && ((liveSession && liveSession.token) || loadChatDraft())) {
            openChat();
        }
    }
})();

// Mobile Navigation Menu
(function () {
    "use strict";
    var menuBtn = document.querySelector(".js-mm-btn");
    var menuDrawer = document.querySelector(".js-mm");
    if (!menuBtn || !menuDrawer) { return; }

    function closeMenu() {
        menuDrawer.hidden = true;
        document.documentElement.classList.remove("mm-aberto");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.setAttribute("aria-label", "Abrir menu");
        document.body.style.overflow = "";
    }

    menuBtn.addEventListener("click", function () {
        if (!menuDrawer.hidden) { return closeMenu(); }
        menuDrawer.hidden = false;
        document.documentElement.classList.add("mm-aberto");
        menuBtn.setAttribute("aria-expanded", "true");
        menuBtn.setAttribute("aria-label", "Fechar menu");
        document.body.style.overflow = "hidden";
    });
    menuDrawer.addEventListener("click", function (ev) {
        if (ev.target.closest("a")) { closeMenu(); }
    });
    document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && !menuDrawer.hidden) { closeMenu(); }
    });
})();
