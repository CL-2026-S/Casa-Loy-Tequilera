import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import TurnstileWidget from "../components/TurnstileWidget";

// Intersection Observer Reveal Component for clean scroll entrance animations
function Reveal({ children, className = "", delay = 0, duration = 650 }) {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    const currentRef = domRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }
    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  return (
    <div
      ref={domRef}
      className={`transition-all ease-out ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
      } ${className}`}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`
      }}
    >
      {children}
    </div>
  );
}

// Helper to fire GA4 & Meta Pixel conversion events when configured
function trackLeadConversion(eventLabel, params = {}) {
  try {
    if (typeof window !== "undefined") {
      if (typeof window.gtag === "function") {
        window.gtag("event", "generate_lead", {
          event_category: "B2B_Maquila",
          event_label: eventLabel,
          ...params
        });
      }
      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", {
          content_name: eventLabel,
          content_category: "Private Label Tequila",
          ...params
        });
      }
    }
  } catch (err) {
    console.warn("Conversion tracking skipped:", err);
  }
}

// Extract UTM parameters from URL for Google Ads / campaign attribution
function getUtmParams() {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  return {
    utm_source: params.get("utm_source") || "",
    utm_medium: params.get("utm_medium") || "",
    utm_campaign: params.get("utm_campaign") || ""
  };
}

const COUNTRY_CODES = [
  { code: "1", label: "🇺🇸 / 🇨🇦 +1" },
  { code: "52", label: "🇲🇽 +52" },
  { code: "34", label: "🇪🇸 +34" },
  { code: "44", label: "🇬🇧 +44" },
  { code: "57", label: "🇨🇴 +57" },
  { code: "49", label: "🇩🇪 +49" },
  { code: "33", label: "🇫🇷 +33" },
  { code: "61", label: "🇦🇺 +61" },
  { code: "971", label: "🇦🇪 +971" }
];

export default function MaquilasV4({ lang = "es" }) {
  const isEs = lang === "es";

  // Dedicated B2B WhatsApp routing by language (only surfaced post-qualification)
  const b2bWhatsappNumber = isEs ? "523325088372" : "14698798739";
  const buildWhatsappUrl = (customText) => {
    const defaultText = isEs
      ? "Hola, acabo de completar el diagnóstico B2B de Casa Loy (NOM 1633) y me gustaría dar seguimiento a mi proyecto."
      : "Hi, I just completed Casa Loy's B2B diagnostic (NOM 1633) and would like to follow up on my tequila project.";
    return `https://wa.me/${b2bWhatsappNumber}?text=${encodeURIComponent(customText || defaultText)}`;
  };

  // =========================================================================
  // 1. SINGLE UNIFIED CONVERSION ENGINE: HERO DIAGNOSTIC QUIZ (4 STEPS + POST-QUALIFICATION)
  // =========================================================================
  const [quizStep, setQuizStep] = useState(1); // 1: Profile, 2: Service, 3: Stage, 4: Personalized Route + Contact, 5: Qualified Success + Cal.com Unlock
  const [quizRenderTime] = useState(() => Date.now());
  const [quizAnswers, setQuizAnswers] = useState({
    profile: "",
    solution: "",
    stage: ""
  });
  const [contactForm, setContactForm] = useState({
    name: "",
    company: "",
    lada: isEs ? "52" : "1",
    phone: "",
    email: "",
    fax_website: "" // Honeypot
  });
  const [quizTurnstile, setQuizTurnstile] = useState("");
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [showPostQuizCal, setShowPostQuizCal] = useState(false);

  // Sync default country code when switching ES/EN
  useEffect(() => {
    setContactForm((prev) => ({ ...prev, lada: isEs ? "52" : "1" }));
  }, [isEs]);

  const handleQuizVerify = useCallback((token) => setQuizTurnstile(token), []);
  const handleQuizExpire = useCallback(() => setQuizTurnstile(""), []);

  const handleNextStep = (field, value, nextStep) => {
    setQuizAnswers((prev) => ({ ...prev, [field]: value }));
    setQuizStep(nextStep);
  };

  // Smoothly scroll to Hero Diagnostic, optionally pre-selecting profile & service so user skips redundant steps
  const jumpToDiagnostic = ({ profile = "", solution = "", targetStep = 1 } = {}) => {
    if (profile || solution) {
      setQuizAnswers((prev) => ({
        ...prev,
        profile: profile || prev.profile,
        solution: solution || prev.solution
      }));
      setQuizStep(targetStep);
      setShowPostQuizCal(false);
    } else if (quizStep === 5) {
      setQuizStep(1);
      setShowPostQuizCal(false);
    }
    const el = document.getElementById("express-quote");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    setQuizError("");
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.phone.trim()) {
      setQuizError(
        isEs
          ? "Por favor ingresa tu nombre, correo y teléfono para poder contactarte."
          : "Please enter your name, email, and phone number so our team can reach you."
      );
      return;
    }

    setIsSubmittingQuiz(true);
    try {
      const utms = getUtmParams();
      const response = await fetch("/api/maquila", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contactForm.name.trim(),
          company: contactForm.company.trim(),
          email: contactForm.email.trim(),
          lada: contactForm.lada,
          phone: contactForm.phone.trim(),
          profile: quizAnswers.profile,
          solution: quizAnswers.solution,
          objective: quizAnswers.profile,
          stage: quizAnswers.stage,
          lang,
          origin: isEs ? "maquiladetequila_v4" : "private_label_v4",
          lead_source_form: "quiz_v4",
          _hp: contactForm.fax_website,
          _render_time: quizRenderTime,
          cf_token: quizTurnstile,
          ...utms
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success !== false) {
        setQuizStep(5);
        trackLeadConversion("diagnostic_quiz_v4", {
          language: lang,
          profile: quizAnswers.profile,
          solution: quizAnswers.solution,
          stage: quizAnswers.stage
        });
      } else {
        setQuizError(
          data.error ||
            (isEs
              ? "No pudimos enviar tu diagnóstico. Por favor intenta nuevamente."
              : "We couldn't submit your diagnostic. Please try again.")
        );
      }
    } catch (error) {
      console.error("Error submitting diagnostic:", error);
      setQuizError(
        isEs
          ? "Problema de conexión. Por favor intenta de nuevo."
          : "Connection issue. Please try again."
      );
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const handleResetQuiz = () => {
    setQuizAnswers({ profile: "", solution: "", stage: "" });
    setContactForm({ name: "", company: "", lada: isEs ? "52" : "1", phone: "", email: "", fax_website: "" });
    setQuizTurnstile("");
    setQuizError("");
    setShowPostQuizCal(false);
    setQuizStep(1);
  };

  // Dynamic, 100% factual recommendation preview shown in Step 4 based on user's actual choices
  const getRecommendedRouteSummary = () => {
    const sol = (quizAnswers.solution || "").toLowerCase();
    const prof = (quizAnswers.profile || "").toLowerCase();

    if (sol.includes("granel") || sol.includes("bulk") || prof.includes("granel") || prof.includes("bulk")) {
      return isEs
        ? {
            badge: "Ruta Recomendada: Tequila a Granel (Bulk)",
            focus: "Suministro continuo de Tequila 100% Agave o Mixto en IBC Totes de 1,000L o autotanques, con cromatografía de gases y certificados CRT NOM 1633 lote por lote."
          }
        : {
            badge: "Recommended Path: Bulk Tequila Supply",
            focus: "Continuous 100% Agave or Mixto supply in 1,000L IBC totes or dedicated road tankers, backed by lot-by-lot gas chromatography and NOM 1633 CRT certificates."
          };
    }

    if (sol.includes("cambio") || sol.includes("igualaci") || sol.includes("switch") || sol.includes("matching") || prof.includes("existente") || prof.includes("existing")) {
      return isEs
        ? {
            badge: "Ruta Recomendada: Transferencia de Destilería Sin Quiebre",
            focus: "Igualación química y sensorial de tu destilado actual vía cromatografía en laboratorio propio, lotes de seguridad y acompañamiento en transferencia ante el CRT."
          }
        : {
            badge: "Recommended Path: Zero-Stockout Distillery Transfer",
            focus: "Exact chemical and sensory replication via in-house gas chromatography, buffer inventory planning, and guided CRT brand transfer."
          };
    }

    if (sol.includes("co-packing") || sol.includes("envasado") || sol.includes("bottling")) {
      return isEs
        ? {
            badge: "Ruta Recomendada: Envasado & Co-Packing de Exportación",
            focus: "Línea automatizada con tanques dedicados TEN-01 (20,000+ L), dosificación volumétrica de precisión e inspección óptica botella por botella en mesa lumínica."
          }
        : {
            badge: "Recommended Path: Export Co-Packing & Bottling",
            focus: "Automated bottling line with dedicated TEN-01 holding tanks (20,000+ L), precision volumetric filling, and bottle-by-bottle light-table optical QA."
          };
    }

    return isEs
      ? {
          badge: "Ruta Recomendada: Marca Privada Llave en Mano",
          focus: "Formulación exclusiva en nuestro Tasting Lab bajo NDA, acompañamiento en trámites ante CRT, IMPI y TTB EE.UU., proveeduría de insumos y envasado de exportación."
        }
      : {
          badge: "Recommended Path: Turnkey Private Label",
          focus: "Exclusive liquid profiling in our Tasting Lab under NDA, full CRT, trademark & US TTB guidance, dry-goods sourcing, and export-grade bottling."
        };
  };

  // =========================================================================
  // 2. INFRASTRUCTURE, FAQS & POST-QUALIFICATION CAL.COM SCHEDULER
  // =========================================================================
  const [activeStation, setActiveStation] = useState(0);
  const [activeStationImage, setActiveStationImage] = useState(0);
  const [activeFaqTab, setActiveFaqTab] = useState("founders");
  const [openFaqKey, setOpenFaqKey] = useState("founders-0");
  const [showScheduler, setShowScheduler] = useState(true);

  useEffect(() => {
    const fetchSiteSettings = async () => {
      try {
        const res = await fetch("/api/cms?type=site_settings");
        if (res.ok) {
          const data = await res.json();
          if (data?.maquila_scheduler?.enabled !== undefined) {
            setShowScheduler(Boolean(data.maquila_scheduler.enabled));
          }
        }
      } catch (err) {
        console.error("Error fetching site settings:", err);
      }
    };
    fetchSiteSettings();
  }, []);

  // Load Cal.com ONLY after the lead completes the Diagnostic AND clicks to unlock the scheduler
  useEffect(() => {
    if (!showScheduler || quizStep !== 5 || !showPostQuizCal) return;

    (function (C, A, L) {
      let p = function (a, ar) { a.q.push(ar); };
      let d = C.document;
      C.Cal = C.Cal || function () {
        let cal = C.Cal;
        let ar = arguments;
        if (!cal.loaded) {
          cal.ns = {};
          cal.q = cal.q || [];
          d.head.appendChild(d.createElement("script")).src = A;
          cal.loaded = true;
        }
        if (ar[0] === L) {
          const api = function () { p(api, arguments); };
          const namespace = ar[1];
          api.q = api.q || [];
          if (typeof namespace === "string") {
            cal.ns[namespace] = cal.ns[namespace] || api;
            p(cal.ns[namespace], ar);
            p(cal, ["initNamespace", namespace]);
          } else p(cal, ar);
          return;
        }
        p(cal, ar);
      };
    })(window, "https://app.cal.com/embed/embed.js", "init");

    if (window.Cal) {
      window.Cal("init", { origin: "https://cal.com" });
      window.Cal("inline", {
        elementOrSelector: "#cal-inline-post-quiz",
        calLink: "internationalcasaloy",
        config: {
          layout: "month_view",
          theme: "light",
          timeZone: "America/Mexico_City",
          timezone: "America/Mexico_City"
        }
      });
      window.Cal("ui", {
        styles: {
          branding: { brandColor: "#8C4723" }
        },
        hideEventTypeDetails: false,
        layout: "month_view"
      });
    }
  }, [showScheduler, quizStep, showPostQuizCal]);

  // =========================================================================
  // 3. BILINGUAL CONTENT DICTIONARY (100% VERIFIED FACTS — DOUBLE-LAYER COPY)
  // =========================================================================
  const content = {
    es: {
      // §1 Hero
      heroBadge: "MAQUILA DE TEQUILA & MARCA PRIVADA · NOM 1633 · JALISCO",
      heroH1Line1: "Crea o Escala tu Marca de Tequila",
      heroH1Line2: "Directo con Destilería NOM 1633.",
      heroSub:
        "Producimos, envasamos y acompañamos la exportación de tu marca desde Ayotlán, Los Altos de Jalisco. Sin intermediarios, con 3,600 hectáreas de agave propio y respaldo normativo ante CRT, IMPI y TTB.",
      heroBullets: [
        {
          lead: "100% dueño de tu fórmula y marca:",
          body: "Desarrollamos tu perfil sensorial exclusivo protegido bajo convenio de confidencialidad (NDA) desde el primer día."
        },
        {
          lead: "Abasto y consistencia asegurados:",
          body: "3,600 hectáreas propias (10.8 millones de agaves desde 1992) y 13.5M L de capacidad anual sin depender de terceros."
        },
        {
          lead: "Exportación real a más de 20 países:",
          body: "Certificaciones vigentes NOM 1633 CRT, USDA Organic, Orgánico Unión Europea y KMD Kosher."
        }
      ],
      heroAnchorModels: "Ver las 3 rutas de producción ↓",
      heroAnchorProcess: "Ver el proceso en 7 fases ↓",

      // Hero Unified Diagnostic Quiz
      quizEyebrow: "DIAGNÓSTICO DE PROYECTO B2B",
      quizTitle: "Responde 3 preguntas para entender tu proyecto y contactarte con la ruta adecuada",
      quizSub:
        "Al finalizar verás tu ruta recomendada y nuestro equipo comercial de destilería te contactará con información acorde a tu proyecto.",
      quizNda: "Confidencialidad garantizada bajo NDA · Exclusivo para proyectos comerciales B2B",
      backBtn: "← Anterior",
      step1Title: "1. ¿Cuál describe mejor tu situación actual?",
      step1Opts: [
        { title: "Fundador / Nueva Marca", desc: "Quiero crear mi propia marca de tequila desde cero" },
        { title: "Marca Existente", desc: "Ya tengo marca y busco cambiar o mejorar destilería" },
        { title: "Distribuidor / Importador", desc: "Tengo red comercial y quiero marca propia o suministro" },
        { title: "Comprador a Granel (Bulk)", desc: "Busco suministro continuo en IBC totes o autotanques" }
      ],
      step2Title: "2. ¿Qué servicio necesitas de Casa Loy?",
      step2Opts: [
        "Marca Privada Llave en Mano (Líquido + Trámites CRT/TTB + Envasado)",
        "Igualación de Perfil y Cambio de Destilería (Transferencia CRT)",
        "Suministro de Tequila a Granel (100% Agave o Mixto)",
        "Servicio de Envasado & Co-Packing de Exportación"
      ],
      step3Title: "3. ¿En qué etapa se encuentra tu proyecto?",
      step3Opts: [
        "Listo para iniciar producción o transferencia de destilería",
        "Planeando lanzamiento de marca comercial (definiendo ruta y alcances)",
        "Tengo marca o concepto y estoy comparando destilerías",
        "Fase exploratoria (busco entender el proceso, requisitos y viabilidad)"
      ],
      step4Title: "Último paso: ¿A dónde te enviamos la orientación para tu proyecto?",
      fieldName: "Tu nombre completo *",
      fieldEmail: "Correo electrónico *",
      fieldPhone: "Teléfono / WhatsApp *",
      fieldCompany: "Empresa o marca (opcional si estás en etapa inicial)",
      quizSubmitBtn: "Enviar Diagnóstico y Recibir Contacto →",
      quizSubmitting: "Enviando diagnóstico...",
      quizSuccessTitle: "¡Diagnóstico Recibido con Éxito!",
      quizSuccessDesc:
        "Nuestro equipo de Marca Privada en Casa Loy ya tiene el contexto de tu proyecto y te contactará directamente para revisar viabilidad, proceso y siguientes pasos.",
      quizUnlockCalBtn: "Agendar Videollamada Técnica de 30 min (Opcional)",
      quizHideCalBtn: "Ocultar calendario",
      quizCalExternal: "Abrir calendario en nueva pestaña ↗",
      quizWaFollowup: "Adelantar seguimiento por WhatsApp",
      quizReset: "Realizar otro diagnóstico",

      // §2 Metrics & Certifications Strip
      metrics: [
        { val: "NOM 1633", label: "Destilería Autorizada CRT", sub: "Registro oficial en Jalisco" },
        { val: "3,600 Has.", label: "Agave Propio desde 1992", sub: "10.8M plantas · Costo blindado" },
        { val: "13.5M L", label: "Capacidad Anual", sub: "Escala sin cuellos de botella" },
        { val: "1.2M L", label: "Cava Subterránea", sub: "Roble Americano, Bourbon y Francés" },
        { val: "20+ Países", label: "Alcance de Exportación", sub: "Trámites CRT, IMPI y TTB" }
      ],
      certStripLabel: "CERTIFICACIONES OFICIALES VIGENTES PARA TU MARCA:",
      certBadges: [
        { name: "NOM 1633 · CRT", detail: "Origen y Exportación" },
        { name: "USDA Organic", detail: "Mercado EE.UU." },
        { name: "Orgánico UE", detail: "27 Países UE y Suiza" },
        { name: "KMD Kosher", detail: "Pureza Certificada" }
      ],

      // §3 Production Models
      modelsEyebrow: "3 RUTAS PARA CADA TIPO DE COMPRADOR",
      modelsTitle: "Elige el Modelo que Encaja con tu Proyecto",
      modelsSub:
        "Tanto si estás creando tu primera marca como si ya vendes tequila y necesitas mayor respaldo industrial, aquí ves exactamente qué incluye cada ruta.",
      models: [
        {
          num: "01",
          badge: "Para Nuevas Marcas",
          featured: true,
          title: "Marca Privada Llave en Mano",
          idealFor: "Emprendedores, fundadores, inversionistas y grupos hospitalarios que crean su marca desde cero.",
          scopeNote: "Acompañamiento integral: desde la receta hasta la botella lista para comercializar.",
          bullets: [
            { lead: "Perfil de sabor exclusivo:", body: "Formulación a medida (Blanco, Reposado, Añejo, Extra Añejo o Cristalino) en nuestro Tasting Lab." },
            { lead: "Guía completa en trámites:", body: "Acompañamiento paso a paso en registros oficiales (IMPI, CRT y aprobación de etiqueta TTB para EE.UU.)." },
            { lead: "Insumos y envasado:", body: "Proveeduría de vidrio, tapones, corchos, etiquetado y embalaje listo para exportación." },
            { lead: "Propiedad legal 100% tuya:", body: "Receta y perfil sensorial protegidos bajo convenio de confidencialidad (NDA)." }
          ],
          cta: "Evaluar mi Marca desde Cero →",
          profileKey: "Fundador / Nueva Marca",
          solutionKey: "Marca Privada Llave en Mano (Líquido + Trámites CRT/TTB + Envasado)"
        },
        {
          num: "02",
          badge: "Para Marcas Activas",
          featured: false,
          title: "Cambio de Destilería Sin Quiebre",
          idealFor: "Marcas existentes que buscan mejor consistencia, protección de costos o mayor capacidad para crecer.",
          scopeNote: "Transición controlada con laboratorio interno para proteger tu sabor y tus ventas.",
          bullets: [
            { lead: "Mismo sabor garantizado:", body: "Replicamos el perfil químico y sensorial de tu destilado actual (cromatografía de gases in-house)." },
            { lead: "Cero pausas en inventario:", body: "Planeamos lotes de seguridad antes de ejecutar la transferencia oficial ante el CRT." },
            { lead: "Protección frente a picos de agave:", body: "Respaldo de 3,600 hectáreas propias (10.8M plantas) para estabilidad de abasto." },
            { lead: "Capacidad real para escalar:", body: "Infraestructura de 13.5M L anuales para pasar de lotes comerciales a volumen global." }
          ],
          cta: "Evaluar Cambio de Destilería →",
          profileKey: "Marca Existente",
          solutionKey: "Igualación de Perfil y Cambio de Destilería (Transferencia CRT)"
        },
        {
          num: "03",
          badge: "Volumen & Envasado",
          featured: false,
          title: "Tequila a Granel & Co-Packing",
          idealFor: "Importadores, distribuidores, envasadoras internacionales y marcas con insumos secos propios.",
          scopeNote: "Despacho continuo en contenedores IBC Totes de 1,000L o autotanques certificados.",
          bullets: [
            { lead: "Tequila 100% Agave y Mixto:", body: "Cada despacho incluye reporte fisicoquímico, cromatografía y certificado CRT NOM 1633." },
            { lead: "Envasado automatizado dedicado:", body: "Tanques de reposo dedicados (TEN-01 de 20,000+ L) y dosificación volumétrica de precisión." },
            { lead: "Control visual botella a botella:", body: "Inspección óptica individual en mesa lumínica, sellado, marbete y empaque de exportación." },
            { lead: "Documentación internacional:", body: "Coordinación documental CRT, TTB y certificados fitosanitarios para más de 20 países." }
          ],
          cta: "Solicitar Ruta de Granel / Co-Packing →",
          profileKey: "Comprador a Granel (Bulk)",
          solutionKey: "Suministro de Tequila a Granel (100% Agave o Mixto)",
          secondaryLink: { to: "/granel", label: "Ver página dedicada de Tequila a Granel →" }
        }
      ],
      // Comparison Table (UX Scannability + GEO Citation Table)
      compTitle: "Comparativa Rápida de Rutas de Producción (NOM 1633)",
      compHeaders: ["Criterio", "Marca Privada Llave en Mano", "Cambio de Destilería", "Granel & Co-Packing"],
      compRows: [
        ["Ideal para", "Fundadores y marcas nuevas desde cero", "Marcas activas que cambian de proveedor", "Importadores, distribuidores y envasadoras"],
        ["Líquido y perfil", "Formulación exclusiva en Tasting Lab", "Igualación exacta por cromatografía", "100% Agave o Mixto con COA lote a lote"],
        ["Trámites incluidos", "Guía IMPI, CRT y TTB EE.UU.", "Transferencia de marca ante el CRT", "Certificados CRT y exportación (+20 países)"],
        ["Formato de entrega", "Botella terminada lista para venta/exportación", "Lotes de seguridad + botella terminada", "IBC Totes 1,000L, autotanques o co-packing"],
        ["Propiedad intelectual", "100% del cliente bajo NDA", "100% del cliente bajo NDA", "Especificación dedicada bajo NDA"]
      ],

      // §4 Why Casa Loy (4 Risks)
      whyEyebrow: "BLINDAJE OPERATIVO · SIN INTERMEDIARIOS",
      whyTitle: "¿Por Qué Producir Directo con Casa Loy y No con Intermediarios?",
      whySub:
        "Resolvemos los 4 riesgos que más dinero y tiempo le cuestan a una marca de tequila al iniciar, migrar o escalar.",
      risks: [
        {
          num: "01",
          title: "Lanzar sin bloqueos legales ni aduanales",
          desc: "Si es tu primera marca, no tienes que descifrar solo las normas del tequila. Te acompañamos en registros ante CRT, IMPI y TTB para evitar rechazos de etiqueta o detenciones en aduana."
        },
        {
          num: "02",
          title: "Cambiar de destilería sin perder ventas",
          desc: "Nuestro laboratorio interno mide la huella química de tu tequila actual con cromatografía de gases y coordinamos lotes puente antes del cambio ante el CRT."
        },
        {
          num: "03",
          title: "Crecer sin sorpresas de abasto ni calidad",
          desc: "Al ser productores agrícolas desde 1992 con 3,600 hectáreas propias (10.8M plantas) y 13.5M L de capacidad, tu marca no queda expuesta a intermediarios ni faltantes."
        },
        {
          num: "04",
          title: "Abrir mercados exigentes desde el inicio",
          desc: "Operamos bajo NOM 1633 CRT con sellos vigentes USDA Organic, Orgánico Unión Europea y KMD Kosher, respaldando tu exportación a más de 20 países."
        }
      ],
      directBannerTitle: "Trato directo de fábrica en Ayotlán, Jalisco — Cero brokers.",
      directBannerDesc:
        "A diferencia de comercializadoras que subcontratan tu tequila a terceros, en Casa Loy el agave, los hornos, la cava, el laboratorio y la línea de envasado operan bajo un mismo techo.",
      directBannerCta: "Evaluar mi Proyecto Directo con Destilería →",

      // §5 7-Phase Process
      processEyebrow: "CÓMO TRABAJAMOS",
      processTitle: "De tu Idea o Marca Actual al Exportado en 7 Fases Claras",
      processSub:
        "Un proceso ordenado y acompañado para que siempre sepas cuál es el siguiente paso, tanto si empiezas de cero como si ya conoces la industria.",
      processSteps: [
        { num: "01", title: "Diagnóstico & NDA", desc: "Entendemos tu perfil, mercado objetivo y firmamos confidencialidad desde el inicio." },
        { num: "02", title: "Sesión Técnica", desc: "Revisamos viabilidad, ruta de destilación, requisitos y alcances junto al equipo comercial." },
        { num: "03", title: "Tasting Lab & Muestras", desc: "Formulamos o igualamos tu perfil sensorial hasta obtener tu aprobación final." },
        { num: "04", title: "CRT, IMPI & TTB", desc: "Acompañamiento en registro de marca, cumplimiento NOM-006 y aprobación de etiquetas." },
        { num: "05", title: "Producción & QA", desc: "Destilación, análisis por cromatografía lote a lote y envasado con inspección óptica." },
        { num: "06", title: "Exportación", desc: "Emisión de certificados CRT, documentación aduanal y coordinación logística." },
        { num: "07", title: "Escala & Reórdenes", desc: "Producción continua y crecimiento acompañado para tu expansión comercial." }
      ],
      processCtaPrompt: "¿En qué fase se encuentra tu proyecto hoy?",
      processCtaBtn: "Indicar mi Etapa en el Diagnóstico →",

      // §6 Inside Casa Loy (9 Stations)
      insideEyebrow: "INFRAESTRUCTURA REAL EN AYOTLÁN, JALISCO",
      insideTitle: "Conoce la Destilería que Respaldará tu Marca",
      insideSub:
        "Contamos con 9 estaciones propias que nos permiten elaborar desde perfiles artesanales en Horno de piedra y Tahona hasta producción continua de gran volumen.",
      insideShortcutCraft: "Ver ruta artesanal (Horno + Tahona + Cobre)",
      insideShortcutScale: "Ver ruta escalable (Autoclave + Columnas + Envasado)",
      insideCtaPrompt: "¿Necesitas ayuda para definir si a tu marca le conviene un perfil artesanal o uno escalable?",
      insideCtaBtn: "Definir mi Ruta en el Diagnóstico →",

      // §7 Sustainability & Certifications Detail
      sustEyebrow: "VENTAJA COMERCIAL PARA TU MARCA",
      sustTitle: "Certificaciones Oficiales y Sustentabilidad que Abren Puertas",
      sustSub:
        "Los compradores y distribuidores en EE.UU., Europa y Asia exigen trazabilidad real. Estas acreditaciones respaldan el posicionamiento de tu marca.",

      // §8 Human Authority (Team)
      teamEyebrow: "PERSONAS REALES DETRÁS DE TU PROYECTO",
      teamTitle: "Trato Directo con el Equipo de Marca Privada y Granel",
      teamSub:
        "Sin call centers ni intermediarios anónimos. Una vez que envías tu diagnóstico, tu proyecto se asigna directamente según tu mercado.",
      teamPrimaryCta: "Iniciar Diagnóstico de Proyecto →",
      teamCardCta: "Ver Tarjeta Digital",

      // §9 FAQs
      faqEyebrow: "PREGUNTAS FRECUENTES B2B",
      faqTitle: "Respuestas Claras para Novatos y Compradores Expertos",
      faqSub:
        "Resolvemos las dudas clave sobre propiedad de fórmula, trámites CRT/NOM 1633, cambio de destilería, visitas técnicas y suministro a granel.",
      tabFounders: "Nuevas Marcas",
      tabExisting: "Cambio de Destilería",
      tabBulk: "Granel & Normativa",

      // §10 Closing CTA & Sticky Bar
      finalCtaEyebrow: "DA EL SIGUIENTE PASO CON DESTILERÍA PROPIA",
      finalCtaTitle: "Completa el Diagnóstico de 3 Preguntas y Recibe Orientación Directa",
      finalCtaDesc:
        "Respalda tu proyecto con 3,600 hectáreas de agave en Los Altos de Jalisco, 13.5M L de capacidad, certificación oficial NOM 1633 y acompañamiento confidencial bajo NDA.",
      finalCtaBtn1: "Iniciar Diagnóstico de Proyecto →",
      finalCtaBtn2: "Explorar Tequila a Granel",
      stickyBtn: "Iniciar Diagnóstico B2B →"
    },
    en: {
      // §1 Hero
      heroBadge: "PRIVATE LABEL TEQUILA & CONTRACT DISTILLING · NOM 1633 · JALISCO",
      heroH1Line1: "Launch or Scale Your Tequila Brand",
      heroH1Line2: "Directly With a NOM 1633 Distillery.",
      heroSub:
        "Turnkey private label manufacturing, seamless distillery transfers, and bulk tequila supply from Ayotlán, the Highlands of Jalisco. Zero brokers, 3,600 hectares of estate agave, and end-to-end CRT & US TTB guidance.",
      heroBullets: [
        {
          lead: "100% ownership of your formula & brand:",
          body: "Bespoke sensory profiling developed exclusively for your label and protected under strict NDA from day one."
        },
        {
          lead: "Guaranteed agave & scalable supply:",
          body: "3,600 estate hectares (10.8 million plants since 1992) and 13.5M L annual distilling capacity under one roof."
        },
        {
          lead: "Export-ready for 20+ global markets:",
          body: "Active NOM 1633 CRT, USDA Organic, EU Organic, and KMD Kosher certifications."
        }
      ],
      heroAnchorModels: "Compare the 3 production paths ↓",
      heroAnchorProcess: "See the 7-phase roadmap ↓",

      // Hero Unified Diagnostic Quiz
      quizEyebrow: "B2B PROJECT DIAGNOSTIC",
      quizTitle: "Answer 3 quick questions so our distillery team can guide your exact path",
      quizSub:
        "You'll see your recommended production route immediately, and our commercial team will follow up with guidance tailored to your project.",
      quizNda: "Strict NDA available from day 1 · Built for commercial B2B tequila projects",
      backBtn: "← Back",
      step1Title: "1. Which best describes your current profile?",
      step1Opts: [
        { title: "Founder / New Brand", desc: "Building my own tequila brand from the ground up" },
        { title: "Existing Tequila Brand", desc: "Already selling and looking to switch or scale distilleries" },
        { title: "Distributor / Importer", desc: "Launching an exclusive label or expanding our spirits portfolio" },
        { title: "Bulk Tequila Buyer", desc: "Sourcing steady volume in 1,000L IBC totes or tankers" }
      ],
      step2Title: "2. What service do you need from Casa Loy?",
      step2Opts: [
        "Turnkey Private Label (Liquid + CRT/TTB Compliance + Bottling)",
        "Liquid Matching & Distillery Switch (CRT Brand Transfer)",
        "Bulk Tequila Supply (100% Agave or Mixto)",
        "Export Co-Packing & Automated Bottling"
      ],
      step3Title: "3. What stage is your project currently in?",
      step3Opts: [
        "Ready to start production or execute distillery transfer",
        "Planning commercial brand launch (defining route & scope)",
        "Have brand/concept and actively comparing distilleries",
        "Exploratory stage (evaluating process, requirements & feasibility)"
      ],
      step4Title: "Final step: Where should our distillery team contact you?",
      fieldName: "Full name *",
      fieldEmail: "Work or personal email *",
      fieldPhone: "Phone / WhatsApp *",
      fieldCompany: "Company or brand name (optional if early stage)",
      quizSubmitBtn: "Submit Diagnostic & Connect With Team →",
      quizSubmitting: "Submitting diagnostic...",
      quizSuccessTitle: "Diagnostic Received!",
      quizSuccessDesc:
        "Casa Loy's Private Label & Bulk team has received your project brief and will reach out directly to walk through feasibility, regulatory steps, and next stages.",
      quizUnlockCalBtn: "Book a 30-Min Technical Video Call (Optional)",
      quizHideCalBtn: "Hide calendar",
      quizCalExternal: "Open calendar in new tab ↗",
      quizWaFollowup: "Follow up on WhatsApp",
      quizReset: "Submit another diagnostic",

      // §2 Metrics & Certifications Strip
      metrics: [
        { val: "NOM 1633", label: "CRT Authorized Distillery", sub: "Official Highland origin" },
        { val: "3,600 Has.", label: "Estate Agave Since 1992", sub: "10.8M plants · Protected supply" },
        { val: "13.5M L", label: "Annual Distilling Capacity", sub: "Seamless commercial scale" },
        { val: "1.2M L", label: "Underground Barrel Cellar", sub: "American, Bourbon & French oak" },
        { val: "20+ Countries", label: "Export-Ready Reach", sub: "CRT, trademark & US TTB support" }
      ],
      certStripLabel: "ACTIVE GLOBAL CERTIFICATIONS BACKING YOUR BRAND:",
      certBadges: [
        { name: "NOM 1633 · CRT", detail: "Origin & Export" },
        { name: "USDA Organic", detail: "US Retail Ready" },
        { name: "EU Organic", detail: "27 EU Nations + CH" },
        { name: "KMD Kosher", detail: "Certified Purity" }
      ],

      // §3 Production Models
      modelsEyebrow: "3 PATHS BUILT FOR EVERY B2B BUYER",
      modelsTitle: "Choose the Production Model That Fits Your Project",
      modelsSub:
        "Whether you are launching your very first tequila label or moving an established brand to a vertically integrated distillery, here is exactly what each path covers.",
      models: [
        {
          num: "01",
          badge: "For New Brands",
          featured: true,
          title: "Turnkey Private Label",
          idealFor: "Founders, entrepreneurs, investors, and hospitality groups creating a tequila brand from scratch.",
          scopeNote: "End-to-end execution: from bespoke liquid formulation to export-ready finished cases.",
          bullets: [
            { lead: "Exclusive flavor profile:", body: "Custom formulation (Blanco, Reposado, Añejo, Extra Añejo, or Cristalino) inside our Tasting Lab." },
            { lead: "Step-by-step regulatory guidance:", body: "Full support for trademark, CRT compliance, and US TTB formula/label approvals." },
            { lead: "Packaging & export bottling:", body: "Glass bottle sourcing, closures, corks, precision labeling, and export-grade master casing." },
            { lead: "100% legal IP ownership:", body: "Your formula and sensory profile belong exclusively to you under strict NDA." }
          ],
          cta: "Start My New Brand Diagnostic →",
          profileKey: "Founder / New Brand",
          solutionKey: "Turnkey Private Label (Liquid + CRT/TTB Compliance + Bottling)"
        },
        {
          num: "02",
          badge: "For Existing Brands",
          featured: false,
          title: "Zero-Stockout Distillery Transfer",
          idealFor: "Active tequila brands seeking better batch consistency, protected agave margins, or scalable capacity.",
          scopeNote: "Controlled transition backed by our in-house analytical lab to protect your flavor and sales.",
          bullets: [
            { lead: "Exact flavor replication:", body: "We map your current liquid's chemical fingerprint (in-house gas chromatography) to match your profile." },
            { lead: "Zero inventory disruption:", body: "Buffer stock planning before executing your official brand transfer with the CRT." },
            { lead: "Insulated from agave price swings:", body: "3,600 hectares of estate agave (10.8M plants) protecting long-term supply stability." },
            { lead: "Built for global growth:", body: "13.5M L annual capacity supporting smooth expansion without switching plants again." }
          ],
          cta: "Evaluate Distillery Transfer →",
          profileKey: "Existing Tequila Brand",
          solutionKey: "Liquid Matching & Distillery Switch (CRT Brand Transfer)"
        },
        {
          num: "03",
          badge: "Volume & Bottling",
          featured: false,
          title: "Bulk Tequila & Co-Packing",
          idealFor: "Importers, distributors, international bottlers, and brands supplying their own dry goods.",
          scopeNote: "Continuous dispatch in 1,000L IBC totes or dedicated certified road tankers.",
          bullets: [
            { lead: "100% Agave & Mixto bulk:", body: "Every shipment includes physicochemical COA, gas chromatography, and official NOM 1633 CRT papers." },
            { lead: "Dedicated automated bottling:", body: "Dedicated holding tanks (20,000+ L TEN-01) with high-precision volumetric dosing." },
            { lead: "Bottle-by-bottle optical QA:", body: "Light-table visual inspection, hermetic corking, tax strip alignment, and export packaging." },
            { lead: "Global export paperwork:", body: "CRT export certificates, US TTB coordination, and phytosanitary clearance for 20+ countries." }
          ],
          cta: "Request Bulk / Co-Packing Path →",
          profileKey: "Bulk Tequila Buyer",
          solutionKey: "Bulk Tequila Supply (100% Agave or Mixto)",
          secondaryLink: { to: "/bulk", label: "Explore dedicated Bulk Tequila page →" }
        }
      ],
      // Comparison Table
      compTitle: "Side-by-Side Comparison of Casa Loy Production Models (NOM 1633)",
      compHeaders: ["Factor", "Turnkey Private Label", "Distillery Transfer", "Bulk & Co-Packing"],
      compRows: [
        ["Best suited for", "First-time founders & new brands", "Existing brands switching distillers", "Importers, distributors & bottlers"],
        ["Liquid & QA", "Custom formulation in Tasting Lab", "Gas chromatography liquid matching", "100% Agave or Mixto with batch COA"],
        ["Regulatory scope", "Trademark, CRT & US TTB guidance", "CRT brand transfer & compliance", "CRT export & phytosanitary clearance"],
        ["Delivery format", "Export-ready finished bottled cases", "Buffer stock + finished cases", "1,000L IBC totes, tankers, or co-packing"],
        ["Formula IP", "100% client-owned under NDA", "100% client-owned under NDA", "Dedicated specs under NDA"]
      ],

      // §4 Why Casa Loy (4 Risks)
      whyEyebrow: "OPERATIONAL CERTAINTY · ZERO BROKERS",
      whyTitle: "Why Serious Brands Produce Directly at Casa Loy Instead of Brokers",
      whySub:
        "We eliminate the 4 operational bottlenecks that cost tequila brands the most time, capital, and momentum.",
      risks: [
        {
          num: "01",
          title: "Launch without regulatory or customs setbacks",
          desc: "Even if this is your first spirits brand, you don't have to navigate tequila regulations alone. We guide you through CRT, trademark, and US TTB filings to avoid label rejections."
        },
        {
          num: "02",
          title: "Switch distilleries with zero stockouts",
          desc: "Our in-house lab analyzes your current tequila via gas chromatography to replicate its exact profile while building buffer stock prior to CRT transfer."
        },
        {
          num: "03",
          title: "Scale with protected agave supply",
          desc: "As estate agave growers since 1992 with 3,600 hectares (10.8M plants) and 13.5M L annual capacity, your brand isn't exposed to third-party broker shortages."
        },
        {
          num: "04",
          title: "Access demanding retail markets from day one",
          desc: "We operate under official NOM 1633 CRT supervision with active USDA Organic, EU Organic, and KMD Kosher certifications ready for 20+ countries."
        }
      ],
      directBannerTitle: "Factory-direct access in Ayotlán, Jalisco — Zero middlemen.",
      directBannerDesc:
        "Unlike brokers who outsource your liquid across third-party plants, Casa Loy owns the agave estates, ovens, stills, underground cellar, QA lab, and bottling line under one roof.",
      directBannerCta: "Evaluate My Project Directly With the Distillery →",

      // §5 7-Phase Process
      processEyebrow: "HOW WE WORK",
      processTitle: "From Initial Concept or Active Brand to Export in 7 Clear Phases",
      processSub:
        "A structured, guided roadmap so first-time founders feel confident and experienced operators see real industrial discipline.",
      processSteps: [
        { num: "01", title: "Diagnostic & NDA", desc: "Align on your brand profile, target market, and execute confidentiality from day one." },
        { num: "02", title: "Technical Review", desc: "Define distilling route, regulatory requirements, and project scope with our team." },
        { num: "03", title: "Tasting Lab & Samples", desc: "Formulate or match your signature profile until final sensory sign-off." },
        { num: "04", title: "CRT & TTB Filings", desc: "Guided trademark, NOM-006 compliance, and US TTB label approval coordination." },
        { num: "05", title: "Distilling & QA", desc: "Scale production, lot-by-lot gas chromatography, and optical-QA bottling." },
        { num: "06", title: "Export Dispatch", desc: "Official CRT export certificates, customs paperwork, and freight coordination." },
        { num: "07", title: "Scale & Reorders", desc: "Scheduled reorders and uninterrupted capacity as your distribution expands." }
      ],
      processCtaPrompt: "Which phase is your project currently in?",
      processCtaBtn: "Select My Stage in the Diagnostic →",

      // §6 Inside Casa Loy (9 Stations)
      insideEyebrow: "REAL INFRASTRUCTURE IN AYOTLÁN, JALISCO",
      insideTitle: "Tour the Distillery Behind Your Tequila Brand",
      insideSub:
        "Explore the 9 in-house stations enabling everything from ancestral Stone Oven and volcanic Tahona expressions to high-volume continuous distillation.",
      insideShortcutCraft: "Explore craft route (Stone Ovens + Tahona + Copper)",
      insideShortcutScale: "Explore scalable route (Autoclaves + Columns + Bottling)",
      insideCtaPrompt: "Not sure whether your brand needs a craft ancestral profile or a scalable high-volume route?",
      insideCtaBtn: "Define Your Path in the Diagnostic →",

      // §7 Sustainability & Certifications Detail
      sustEyebrow: "COMMERCIAL EDGE FOR YOUR BRAND",
      sustTitle: "Official Certifications & Circular Sustainability Retailers Demand",
      sustSub:
        "US, European, and global spirits buyers prioritize verified origin and ESG accountability. These credentials strengthen your brand's shelf positioning.",

      // §8 Human Authority (Team)
      teamEyebrow: "REAL PEOPLE BEHIND EVERY BATCH",
      teamTitle: "Direct Access to Our Private Label & Bulk Leadership",
      teamSub:
        "No anonymous brokers or call centers. Once you complete the diagnostic, your inquiry is routed directly to our specialist for your target market.",
      teamPrimaryCta: "Start Project Diagnostic →",
      teamCardCta: "Digital Contact Card",

      // §9 FAQs
      faqEyebrow: "B2B FREQUENTLY ASKED QUESTIONS",
      faqTitle: "Straight Answers for Both First-Time Founders & Industry Veterans",
      faqSub:
        "Clear answers on formula ownership, NOM 1633 CRT compliance, distillery switching, plant audits, and bulk supply.",
      tabFounders: "New Brands",
      tabExisting: "Switching Distillery",
      tabBulk: "Bulk & Compliance",

      // §10 Closing CTA & Sticky Bar
      finalCtaEyebrow: "BUILD WITH A REAL HIGHLANDS ORIGIN",
      finalCtaTitle: "Complete the 3-Question Diagnostic & Connect Directly With Our Distillery",
      finalCtaDesc:
        "Back your brand with 3,600 estate agave hectares in the Highlands of Jalisco, 13.5M L annual capacity, official NOM 1633 certification, and NDA protection.",
      finalCtaBtn1: "Start Project Diagnostic →",
      finalCtaBtn2: "Explore Bulk Tequila",
      stickyBtn: "Start B2B Diagnostic →"
    }
  };

  const t = content[lang] || content.es;
  const routeSummary = getRecommendedRouteSummary();

  // =========================================================================
  // 4. 9 VERIFIED DISTILLERY STATIONS (REAL PHOTOS & APPROVED TECHNICAL COPY)
  // =========================================================================
  const stations = [
    {
      num: "",
      tag: isEs ? "Destilería" : "Distillery",
      name: isEs ? "Nuestra Destilería" : "Our Distillery",
      images: [
        {
          src: "/Casa Loy Tequilera Naves.webp",
          label: isEs ? "Destilería" : "Distillery",
          copperTag: isEs ? "NUESTRA DESTILERÍA" : "OUR DISTILLERY",
          whiteTag: isEs ? "Ayotlán, Los Altos de Jalisco" : "Ayotlán, The Highlands of Jalisco",
          desc: isEs
            ? "Desde Ayotlán, Casa Loy recibe cada proyecto en instalaciones propias con estructura industrial, herencia familiar y visión de largo plazo."
            : "In Ayotlán, Casa Loy welcomes every brand into a family-owned distillery built with real origin, industrial reliability, and long-term vision.",
          specs: isEs ? ["Los Altos de Jalisco", "Ayotlán", "NOM 1633"] : ["Highlands of Jalisco", "Ayotlán", "NOM 1633"]
        },
        {
          src: "/Empleado Casa Loy Tequilera en campos de Ayotlán.webp",
          label: isEs ? "Nuestra Gente" : "Our People",
          copperTag: isEs ? "PERSONAS REALES" : "REAL PEOPLE",
          whiteTag: isEs ? "Acompañamiento técnico cercano" : "Hands-On Project Guidance",
          desc: isEs
            ? "Cada marca cuenta con seguimiento directo de ejecutivos comerciales, maestros tequileros, laboratorio de calidad, cumplimiento CRT y exportación."
            : "Every brand receives direct guidance from account executives, master distillers, QA/QC lab chemists, regulatory specialists, and export coordinators.",
          specs: isEs ? ["Trato Directo", "Maestros Tequileros", "Soporte Integral"] : ["Zero Brokers", "Master Distillers", "Dedicated Support"]
        }
      ]
    },
    {
      num: "01",
      tag: isEs ? "Jima" : "Harvest",
      name: isEs ? "Campos de Agave & Jima" : "Agave Fields & Harvest",
      images: [
        {
          src: "/Campo de Agave Ayotlán Casa Loy Tequilera.webp",
          label: isEs ? "Campos de Agave" : "Estate Fields",
          copperTag: isEs ? "01 · CAMPOS DE AGAVE" : "01 · ESTATE AGAVE FIELDS",
          whiteTag: isEs ? "3,600 Hectáreas Propias" : "3,600 Estate Hectares",
          desc: isEs
            ? "Más de 3,600 hectáreas de cultivo propio en Ayotlán, Jalisco, a más de 1,600 metros de altura en suelos rojos volcánicos ricos en minerales."
            : "Over 3,600 hectares of estate Blue Weber agave in Ayotlán, Jalisco, grown above 1,600m elevation in mineral-rich red volcanic soil.",
          specs: isEs ? ["3,600 Has. Propias", "Suelo Volcánico", "Desde 1992"] : ["3,600 Estate Has.", "Volcanic Soil", "Since 1992"]
        },
        {
          src: "/Jima.webp",
          label: isEs ? "Jima Baja" : "Close-Shave Harvest",
          copperTag: isEs ? "01 · JIMA DE AGAVE" : "01 · AGAVE HARVESTING",
          whiteTag: isEs ? "6-7 Años de Maduración" : "6-7 Year Maturity",
          desc: isEs
            ? "Jima baja ejecutada por jimadores expertos en agaves maduros, concentrando azúcares nobles y grados Brix óptimos para cada perfil."
            : "Close-shave harvesting by seasoned jimadores on 6-7 year mature agaves, isolating the sweet core and peak natural Brix sugars.",
          specs: isEs ? ["Jima Baja", "6-7 Años", "Grados Brix"] : ["Close-Shave Cut", "6-7 Years", "Peak Brix"]
        }
      ]
    },
    {
      num: "02",
      tag: isEs ? "Cocimiento" : "Cooking",
      name: isEs ? "Hornos, Autoclaves & Serpentín" : "Stone Ovens, Autoclaves & Steam",
      images: [
        {
          src: "/Cocimiento de Agave.webp",
          label: isEs ? "Hornos de Piedra" : "Stone Ovens",
          copperTag: isEs ? "02 · HORNOS DE MAMPOSTERÍA" : "02 · TRADITIONAL STONE OVENS",
          whiteTag: isEs ? "PERFIL TRADICIONAL" : "TRADITIONAL PROFILE",
          desc: isEs
            ? "Cocimiento lento al vapor en hornos de mampostería para notas profundas de agave cocido, caramelo y miel."
            : "Slow steam cooking in traditional masonry ovens for deep cooked-agave, honey, and caramel complexity.",
          specs: isEs ? ["Mampostería", "Perfil Artesanal", "Agave Cocido"] : ["Masonry Ovens", "Craft Profile", "Rich Cooked Agave"]
        },
        {
          src: "/Autoclaves Acero Inoxidable Casa Loy.jpg",
          label: isEs ? "Autoclave" : "Autoclaves",
          copperTag: isEs ? "02 · AUTOCLAVE CONTROLADO" : "02 · CONTROLLED AUTOCLAVE",
          whiteTag: isEs ? "PERFIL CONSISTENTE" : "CONSISTENT PROFILE",
          desc: isEs
            ? "Cocción controlada de alta eficiencia para perfiles limpios, suaves y altamente repetibles en marcas en expansión."
            : "Precision steam cooking engineered for clean, smooth, and repeatable profiles ideal for scaling brands.",
          specs: isEs ? ["Autoclave Acero", "Repetibilidad", "Escalable"] : ["Stainless Autoclave", "Repeatability", "Scalable"]
        },
        {
          src: "/Cocedores Serpentin Vapor Tequila Casa Loy.jpg",
          label: isEs ? "Serpentín Vapor" : "Steam-Coil",
          copperTag: isEs ? "02 · COCEDORES DE VAPOR" : "02 · STEAM-COIL COOKERS",
          whiteTag: isEs ? "ESCALA COMERCIAL" : "COMMERCIAL SCALE",
          desc: isEs
            ? "Cocimiento controlado de jugo crudo con serpentín de vapor para eficiencia de volumen y consistencia comercial."
            : "Controlled raw-juice steam-coil cooking built for commercial consistency and high-volume efficiency.",
          specs: isEs ? ["Serpentín Vapor", "Alto Volumen", "Eficiencia"] : ["Steam Coil", "High Volume", "Efficient"]
        }
      ]
    },
    {
      num: "03",
      tag: isEs ? "Molienda" : "Milling",
      name: isEs ? "Tahona, Molino de Tornillo & Crudo" : "Tahona, Screw Mill & Raw",
      images: [
        {
          src: "/Tahona Agave Molienda.webp",
          label: isEs ? "Tahona Volcánica" : "Volcanic Tahona",
          copperTag: isEs ? "03 · TAHONA VOLCÁNICA" : "03 · VOLCANIC TAHONA",
          whiteTag: isEs ? "MOLIENDA ANCESTRAL" : "ANCESTRAL MILLING",
          desc: isEs
            ? "Molienda en piedra volcánica para expresiones ultra-premium, artesanales y de autor con máximo carácter de agave."
            : "Volcanic stone wheel crushing for ultra-premium, artisanal, and character-driven agave expressions.",
          specs: isEs ? ["Piedra Volcánica", "Lotes de Autor", "Ultra-Premium"] : ["Volcanic Stone", "Artisanal", "Ultra-Premium"]
        },
        {
          src: "/Molino Rosh Molienda Agave Casa Loy.jpg",
          label: isEs ? "Molino Tornillo" : "Screw Mill",
          copperTag: isEs ? "03 · MOLINO DE TORNILLO" : "03 · SCREW MILL",
          whiteTag: isEs ? "EXTRACCIÓN NOBLE" : "GENTLE EXTRACTION",
          desc: isEs
            ? "Prensado continuo de inspiración vinícola que extrae jugos limpios, equilibrados y libres de amargor."
            : "Winemaking-inspired continuous pressing delivering clean, balanced agave extraction without harsh tannins.",
          specs: isEs ? ["Prensado Noble", "Limpieza", "Equilibrio"] : ["Gentle Press", "Clean Profile", "Balanced"]
        },
        {
          src: "/Molino Desgarrador Agave.jpg",
          label: isEs ? "Extracción Crudo" : "Raw Extraction",
          copperTag: isEs ? "03 · EXTRACCIÓN EN CRUDO" : "03 · RAW EXTRACTION",
          whiteTag: isEs ? "VOLUMEN ESCALABLE" : "SCALABLE VOLUME",
          desc: isEs
            ? "Ruta eficiente para marcas comerciales y granel que requieren constancia absoluta a gran volumen."
            : "High-efficiency extraction tailored for commercial brands and bulk supply needing strict batch uniformity.",
          specs: isEs ? ["Gran Escala", "Consistencia", "Uniformidad"] : ["High Scale", "Uniformity", "Consistent"]
        }
      ]
    },
    {
      num: "04",
      tag: isEs ? "Fermentación" : "Fermentation",
      name: isEs ? "Fermentación Abierta & Cerrada" : "Open & Closed Fermentation",
      images: [
        {
          src: "/Fermentación.webp",
          label: isEs ? "Abierta" : "Open-Air",
          copperTag: isEs ? "04 · FERMENTACIÓN ABIERTA" : "04 · OPEN FERMENTATION",
          whiteTag: isEs ? "PERFIL EXPRESIVO" : "EXPRESSIVE AROMATICS",
          desc: isEs
            ? "Tanques abiertos de acero inoxidable que potencian complejidad aromática natural y carácter de terroir."
            : "Open stainless steel tanks designed to elevate natural aromatic complexity and Highland terroir expression.",
          specs: isEs ? ["Tanques Abiertos", "Aromas Naturales", "Terroir"] : ["Open Tanks", "Rich Aromatics", "Terroir"]
        },
        {
          src: "/Tanques Fermentacion Cerrada Acero Casa Loy.jpg",
          label: isEs ? "Cerrada" : "Closed Stainless",
          copperTag: isEs ? "04 · FERMENTACIÓN CERRADA" : "04 · CLOSED FERMENTATION",
          whiteTag: isEs ? "CONTROL ABSOLUTO" : "STRICT CONTROL",
          desc: isEs
            ? "Batería cerrada con control térmico para perfiles limpios, estables y reproducibles lote tras lote."
            : "Temperature-controlled closed tanks ensuring clean, crisp, and reproducible profiles batch after batch.",
          specs: isEs ? ["Control Térmico", "Estabilidad", "Lote a Lote"] : ["Thermal Control", "Stability", "Batch-to-Batch"]
        }
      ]
    },
    {
      num: "05",
      tag: isEs ? "Destilación" : "Distillation",
      name: isEs ? "Cobre, Platillos & Columnas" : "Copper, Plates & Columns",
      images: [
        {
          src: "/Destilación.webp",
          label: isEs ? "Alambiques Cobre" : "Copper Pots",
          copperTag: isEs ? "05 · ALAMBIQUES DE COBRE" : "05 · COPPER POT STILLS",
          whiteTag: isEs ? "CARÁCTER DE AUTOR" : "SIGNATURE CHARACTER",
          desc: isEs
            ? "Doble destilación en cobre puro para mayor textura en boca, notas dulces y elegancia tradicional."
            : "Double distillation in pure copper pot stills for rich mouthfeel, aromatic depth, and craft elegance.",
          specs: isEs ? ["100% Cobre", "Textura Sedosa", "Craft"] : ["Pure Copper", "Rich Mouthfeel", "Craft"]
        },
        {
          src: "/Alambiques Acero Inoxidable Platillos Cobre Casa Loy.jpg",
          label: isEs ? "Acero y Cobre" : "Stainless + Copper",
          copperTag: isEs ? "05 · ACERO CON PLATILLOS DE COBRE" : "05 · STAINLESS + COPPER PLATES",
          whiteTag: isEs ? "PERFIL BALANCEADO" : "BALANCED PROFILE",
          desc: isEs
            ? "Precisión del acero inoxidable combinada con interacción de cobre para expresiones suaves y refinadas."
            : "Precision stainless stills fitted with copper plates delivering smooth, refined, and balanced expressions.",
          specs: isEs ? ["Suavidad", "Balance", "Precisión"] : ["Smoothness", "Balance", "Precision"]
        },
        {
          src: "/Columnas Destilacion Tequila Casa Loy.jpg",
          label: isEs ? "Columnas" : "Columns",
          copperTag: isEs ? "05 · COLUMNAS CONTINUAS" : "05 · CONTINUOUS COLUMNS",
          whiteTag: isEs ? "PRODUCCIÓN ESCALABLE" : "SCALABLE OUTPUT",
          desc: isEs
            ? "Destilación continua de alta pureza diseñada para marcas con proyecciones de crecimiento y exportación."
            : "High-purity continuous column distillation engineered for high-volume brands and global export scaling.",
          specs: isEs ? ["Alta Pureza", "Volumen Continuo", "Exportación"] : ["High Purity", "Continuous Scale", "Export Ready"]
        }
      ]
    },
    {
      num: "06",
      tag: isEs ? "Maduración" : "Aging",
      name: isEs ? "Cava Subterránea de Barricas" : "Underground Barrel Cellar",
      images: [
        {
          src: "/Pasillo Cava de Añejamiento.webp",
          label: isEs ? "Cava Subterránea" : "Underground Cellar",
          copperTag: isEs ? "06 · CAVA SUBTERRÁNEA" : "06 · UNDERGROUND CELLAR",
          whiteTag: isEs ? "1.2M LITROS DE CAPACIDAD" : "1.2M LITER CAPACITY",
          desc: isEs
            ? "Bóveda subterránea de microclima estable que reduce mermas y permite maduración pausada y uniforme."
            : "Thermally stable vaulted cellars reducing evaporation loss and fostering slow, uniform wood integration.",
          specs: isEs ? ["1.2M Litros", "Microclima Estable", "Baja Merma"] : ["1.2M Liters", "Steady Microclimate", "Low Angel's Share"]
        },
        {
          src: "/Cava de Añejamiento.webp",
          label: isEs ? "Programa Barricas" : "Barrel Program",
          copperTag: isEs ? "06 · PROGRAMA DE BARRICAS" : "06 · BARREL PORTFOLIO",
          whiteTag: isEs ? "ROBLE AMERICANO, BOURBON & FRANCÉS" : "AMERICAN, BOURBON & FRENCH OAK",
          desc: isEs
            ? "Reposado, Añejo, Extra Añejo y Cristalino en barricas seleccionadas de Roble Blanco Americano, Bourbon y Roble Francés."
            : "Custom maturation in Virgin American Oak, First-Fill Bourbon, and French Oak casks for Reposado through Extra Añejo.",
          specs: isEs ? ["Roble Americano", "Bourbon", "Roble Francés"] : ["American Oak", "Bourbon Casks", "French Oak"]
        }
      ]
    },
    {
      num: "07",
      tag: isEs ? "Laboratorio" : "QA & Tasting",
      name: isEs ? "Laboratorio & Tasting Lab" : "In-House QA & Tasting Lab",
      images: [
        {
          src: "/Laboratorio Maquilas.webp",
          label: isEs ? "Cromatografía" : "Analytical QA",
          copperTag: isEs ? "07 · LABORATORIO DE CALIDAD" : "07 · ANALYTICAL LAB",
          whiteTag: isEs ? "CERTIFICACIÓN CRT LOTE A LOTE" : "BATCH CRT COMPLIANCE",
          desc: isEs
            ? "Cromatografía de gases y análisis fisicoquímicos en sitio para garantizar cumplimiento NOM-006 y exportación global."
            : "In-house gas chromatography and physicochemical testing verifying every batch for CRT and international customs clearance.",
          specs: isEs ? ["Cromatografía", "Control Lote a Lote", "Certificado COA"] : ["Gas Chromatography", "Batch QA", "Official COA"]
        },
        {
          src: "/Recorrido Diamante Cava Cata.webp",
          label: isEs ? "Tasting Lab" : "Tasting Salon",
          copperTag: isEs ? "07 · TASTING LAB EN CAVA" : "07 · IN-CELLAR TASTING LAB",
          whiteTag: isEs ? "PERFILADO SENSORIAL" : "SENSORY PROFILING",
          desc: isEs
            ? "Sesiones de cata guiadas en nuestra cava para calibrar el sabor exacto de tu marca junto a nuestros maestros tequileros."
            : "Private in-cellar tasting sessions to calibrate and sign off on your brand's signature profile with our master distillers.",
          specs: isEs ? ["Panel Sensorial", "Muestras a Medida", "Aprobación Final"] : ["Sensory Panel", "Custom Samples", "Formula Lock"]
        }
      ]
    },
    {
      num: "08",
      tag: isEs ? "Envasado" : "Bottling",
      name: isEs ? "Envasado & Inspección" : "Packaging & Inspection",
      images: [
        {
          src: "/Linea Embotellado Tanque Envasado Casa Loy.jpg",
          label: isEs ? "Línea Envasado" : "Bottling Line",
          copperTag: isEs ? "08 · LÍNEA DE ENVASADO" : "08 · AUTOMATED BOTTLING",
          whiteTag: isEs ? "TANQUES DEDICADOS TEN-01 (20,000+ L)" : "DEDICATED TEN-01 TANKS (20,000+ L)",
          desc: isEs
            ? "Tanques dedicados de 20,000+ L y línea automatizada con dosificación volumétrica exacta, taponado hermético y etiquetado de precisión."
            : "Dedicated 20,000+ L holding tanks and automated bottling with exact volumetric filling, hermetic corking, and precision labeling.",
          specs: isEs ? ["Tanques TEN-01", "20,000+ L", "Co-Packing"] : ["TEN-01 Tanks", "20,000+ L", "Co-Packing"]
        },
        {
          src: "/Embotellado 2.webp",
          label: isEs ? "Inspección Óptica" : "Optical QA",
          copperTag: isEs ? "08 · INSPECCIÓN DE CALIDAD" : "08 · QUALITY INSPECTION",
          whiteTag: isEs ? "MESA LUMÍNICA DE EXPORTACIÓN" : "LIGHT-TABLE OPTICAL QA",
          desc: isEs
            ? "Revisión individual en mesa lumínica, sellado, marbete fiscal y embalaje reforzado listo para exportación."
            : "Bottle-by-bottle light-table verification, tamper-evident sealing, tax strip alignment, and export-ready master casing.",
          specs: isEs ? ["Mesa Lumínica", "Botella a Botella", "Apto Exportación"] : ["Light Table QA", "Bottle-by-Bottle", "Export Ready"]
        }
      ]
    }
  ];

  // =========================================================================
  // 5. VERIFIED B2B FAQS (100% FACTUAL — ALL RENDERED IN DOM FOR SEO & GEO)
  // =========================================================================
  const faqData = {
    founders: [
      {
        q: isEs
          ? "¿Cómo comienzo mi propia marca de tequila desde cero si no tengo experiencia previa?"
          : "How do I start my own private label tequila brand from scratch?",
        a: isEs
          ? "El proceso inicia definiendo tu perfil organoléptico (sabor), alcance comercial y mercado objetivo. Casa Loy te acompaña paso a paso: formulación líquida en nuestro Tasting Lab, guía en trámites oficiales ante el CRT, IMPI y TTB (EE.UU.), proveeduría de botella, diseño de etiqueta, envasado y preparación para exportación."
          : "It begins by defining your target sensory profile, commercial scope, and destination market. Casa Loy guides you step by step: custom liquid formulation in our Tasting Lab, official CRT, trademark, and US TTB guidance, glass and packaging sourcing, bottling, and export preparation."
      },
      {
        q: isEs
          ? "¿Quién es el dueño legal de la fórmula y firman convenio de confidencialidad (NDA)?"
          : "Who owns the legal formula of my tequila, and do you sign an NDA?",
        a: isEs
          ? "Tú y tu empresa son propietarios al 100% de la marca, la receta y el perfil sensorial desarrollado. Firmamos convenio de confidencialidad (NDA) y acuerdos de propiedad intelectual desde el primer día para proteger tu proyecto con exclusividad."
          : "You and your company own 100% of your brand, recipe, and custom sensory profile. We execute strict Non-Disclosure Agreements (NDAs) and IP exclusivity contracts from day one."
      },
      {
        q: isEs
          ? "¿Qué es la NOM 1633 y por qué importa para mi marca?"
          : "What is NOM 1633 and why does it matter for my tequila brand?",
        a: isEs
          ? "La NOM 1633 es nuestro registro oficial autorizado ante el Consejo Regulador del Tequila (CRT) en Ayotlán, Los Altos de Jalisco. Garantiza autenticidad de origen, apego estricto a la norma NOM-006-SCFI y la facultad de emitir certificados oficiales para comercializar en México y exportar a más de 20 países."
          : "NOM 1633 is our official distillery authorization issued by Mexico's Tequila Regulatory Council (CRT) in Ayotlán, the Highlands of Jalisco. It verifies authentic denomination of origin, strict NOM-006 compliance, and direct issuance of export certificates for 20+ markets."
      },
      {
        q: isEs
          ? "¿Puedo visitar la destilería en Jalisco para conocer las instalaciones?"
          : "Can I visit the distillery facilities in Jalisco?",
        a: isEs
          ? "Sí. Recibimos visitas técnicas y auditorías de proyectos formalizados en Ayotlán, Jalisco, para recorrer nuestros campos de agave, hornos, autoclaves, alambiques, cava subterránea y laboratorio de calidad en persona."
          : "Yes. We welcome technical inspections and project meetings at our Ayotlán, Jalisco distillery to tour our agave estates, ovens, autoclaves, stills, underground cellar, and QA laboratory in person."
      }
    ],
    existing: [
      {
        q: isEs
          ? "¿Cómo garantizan que mi tequila sabrá igual y no perderé inventario al cambiar de destilería?"
          : "How do you guarantee flavor consistency and zero stockouts when switching distilleries?",
        a: isEs
          ? "Trazamos un cronograma de transición coordinado: analizamos químicamente tu destilado actual con cromatografía de gases en nuestro laboratorio interno para replicar su perfil exacto, y planeamos lotes de seguridad antes de gestionar la transferencia oficial de tu marca ante el CRT."
          : "We execute a coordinated transition plan: our in-house analytical lab maps your existing tequila's chemical fingerprint via gas chromatography to replicate its exact profile, and we plan buffer inventory prior to transferring your brand registration with the CRT."
      },
      {
        q: isEs
          ? "¿Cómo respaldan la estabilidad de abasto de agave al escalar?"
          : "How do you protect agave supply stability as our brand scales?",
        a: isEs
          ? "Somos agricultores de agave desde 1992 con más de 3,600 hectáreas propias (10.8 millones de plantas de Agave Tequilana Weber) en Los Altos de Jalisco y 13.5M L de capacidad anual. La integración vertical evita depender de intermediarios y protege la continuidad de tu producción."
          : "We have cultivated estate Blue Weber agave since 1992 across 3,600+ hectares (10.8 million plants) in the Highlands of Jalisco, paired with 13.5M L annual distilling capacity. Vertical integration shields your supply chain from third-party volatility."
      },
      {
        q: isEs
          ? "¿Pueden formular un perfil de autor totalmente exclusivo que no compartan con otras marcas?"
          : "Can you develop a completely exclusive profile that won't be shared with other brands?",
        a: isEs
          ? "Sí. Desarrollamos perfiles organolépticos blindados por contrato bajo cláusulas de exclusividad y NDA que no pueden ser replicados ni comercializados con ninguna otra marca."
          : "Yes. We engineer bespoke flavor profiles protected under strict exclusivity and NDA clauses that cannot be replicated or sold to any other brand."
      }
    ],
    bulk: [
      {
        q: isEs
          ? "¿En qué formatos entregan el tequila a granel y con qué análisis?"
          : "How do you ship bulk tequila and what lab documentation is included?",
        a: isEs
          ? "Suministramos Tequila 100% Agave y Tequila Mixto en contenedores IBC Totes de 1,000 litros y en autotanques (cisternas) certificados. Cada despacho incluye reporte fisicoquímico, cromatografía de gases y certificados oficiales del CRT bajo NOM 1633."
          : "We supply continuous 100% Agave and Mixto bulk tequila in 1,000L IBC totes or dedicated certified road tankers. Every dispatch is accompanied by official physicochemical COAs, gas chromatography, and NOM 1633 CRT documentation."
      },
      {
        q: isEs
          ? "¿Qué certificaciones tienen vigentes para exportar a EE.UU., Europa y otros mercados?"
          : "What active certifications do you hold for US, European, and global export?",
        a: isEs
          ? "Operamos bajo certificación oficial NOM 1633 del CRT y mantenemos vigentes USDA Organic (EE.UU.), Certificación Orgánica de la Unión Europea (27 países UE y Suiza) y KMD Kosher, además de soporte en trámites TTB y certificados fitosanitarios para más de 20 países."
          : "We operate under official CRT NOM 1633 authorization and maintain active USDA Organic, EU Organic (27 EU member states and Switzerland), and KMD Kosher certifications—plus US TTB and phytosanitary export coordination for 20+ countries."
      },
      {
        q: isEs
          ? "¿Cuál es la diferencia entre Marca Privada Llave en Mano y Tequila a Granel?"
          : "What is the difference between Turnkey Private Label and Bulk Tequila?",
        a: isEs
          ? "En Marca Privada Llave en Mano entregamos tu producto terminado en botella etiquetada y lista para venta o exportación, acompañando trámites CRT/IMPI/TTB. En Tequila a Granel entregamos el líquido certificado en IBC totes de 1,000L o autotanques para empresas que envasan en destino o manejan su propia operación de embotellado."
          : "Turnkey Private Label delivers your finished, bottled, labeled, and export-ready product alongside CRT/TTB guidance. Bulk Tequila delivers certified liquid in 1,000L IBC totes or tankers for international bottlers and distributors handling packaging separately."
      }
    ]
  };

  return (
    <div className="bg-[#fcf9f3] text-[#1c1c18] pb-20 md:pb-0">
      {/* =====================================================================
          §1. HERO SPLIT — VALUE PROP ORIENTED TO LEAD + UNIFIED DIAGNOSTIC QUIZ
          ===================================================================== */}
      <section className="relative w-full bg-[#161412] overflow-hidden pt-24 sm:pt-28 pb-14 lg:pb-20">
        <div className="absolute inset-0 z-0">
          <img
            src="/Naves Industriales Casa Loy Tequilera.webp"
            alt={isEs ? "Destilería Casa Loy Tequilera NOM 1633 en Ayotlán, Jalisco" : "Casa Loy NOM 1633 Tequila Distillery in Ayotlán, Jalisco"}
            className="w-full h-full object-cover brightness-[0.38]"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#141210]/95 via-[#141210]/85 to-[#141210]/72" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start lg:items-center">
            {/* LEFT COLUMN: BUYER-CENTRIC VALUE PROPOSITION */}
            <div className="lg:col-span-6 text-left space-y-5">
              <div className="inline-flex items-center gap-2 bg-[#8C4723]/30 border border-[#FDA377]/45 px-3.5 py-1.5 text-[11px] font-navigation uppercase tracking-[0.2em] text-[#FDA377] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FDA377]" />
                <span>{t.heroBadge}</span>
              </div>

              <h1 className="font-serif leading-[1.06] tracking-tight text-white [text-shadow:_0_2px_16px_rgba(0,0,0,0.65)]">
                <span className="block font-medium text-[clamp(32px,4.1vw,52px)]">{t.heroH1Line1}</span>
                <span className="block font-medium text-[clamp(32px,4.1vw,52px)] text-[#F6E4D5]">{t.heroH1Line2}</span>
              </h1>

              <p className="text-white/90 font-normal leading-relaxed text-[15px] sm:text-base max-w-xl">
                {t.heroSub}
              </p>

              {/* 3 Scannable Double-Layer Bullets (Bold Lead + Clear Value) */}
              <ul className="space-y-3 pt-1 max-w-xl">
                {t.heroBullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-[15px] text-white/90 leading-snug">
                    <span className="material-symbols-outlined text-[#FDA377] text-lg shrink-0 mt-0.5">
                      verified
                    </span>
                    <span>
                      <strong className="font-semibold text-white">{b.lead}</strong>{" "}
                      <span className="font-light text-white/85">{b.body}</span>
                    </span>
                  </li>
                ))}
              </ul>

              {/* Clean In-Page Orientation Anchors (No Unfiltered WhatsApp Distraction) */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#modelos"
                  className="inline-flex items-center gap-1.5 border border-white/35 hover:border-[#FDA377] hover:bg-white/10 text-white font-navigation text-[11px] uppercase tracking-[0.18em] font-semibold px-4 py-2.5 transition-all"
                >
                  {t.heroAnchorModels}
                </a>
                <a
                  href="#proceso"
                  className="inline-flex items-center gap-1.5 text-white/85 hover:text-[#FDA377] font-navigation text-[11px] uppercase tracking-[0.18em] font-semibold px-1 py-2.5 transition-all underline underline-offset-4"
                >
                  {t.heroAnchorProcess}
                </a>
              </div>
            </div>

            {/* RIGHT COLUMN: SINGLE UNIFIED DIAGNOSTIC QUIZ ENGINE */}
            <div id="express-quote" className="lg:col-span-6 w-full">
              <div id="quiz" className="bg-[#FCF9F3] text-[#1C1C18] border-t-4 border-[#8C4723] shadow-2xl p-5 sm:p-7 text-left">
                {/* Quiz Header */}
                {quizStep <= 4 && (
                  <div className="border-b border-[#1c1c18]/10 pb-4 mb-5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-navigation text-[11px] uppercase tracking-[0.22em] text-[#8C4723] font-bold">
                        {t.quizEyebrow}
                      </span>
                      <span className="font-navigation text-[11px] uppercase tracking-wider font-bold text-[#3B312B] bg-[#F2ECE1] px-2.5 py-0.5">
                        {isEs ? `Paso ${quizStep} de 4` : `Step ${quizStep} of 4`}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1c1c18] leading-snug">
                      {t.quizTitle}
                    </h2>
                    <p className="text-sm text-[#3B312B] mt-1.5 leading-relaxed">
                      {t.quizSub}
                    </p>

                    {/* Progress Bar + Back Action */}
                    <div className="mt-3.5">
                      <div className="w-full h-1.5 bg-[#1c1c18]/10 overflow-hidden">
                        <div
                          className="h-full bg-[#8C4723] transition-all duration-300"
                          style={{ width: `${(quizStep / 4) * 100}%` }}
                        />
                      </div>
                      {quizStep > 1 && (
                        <div className="flex justify-end mt-2">
                          <button
                            type="button"
                            onClick={() => setQuizStep((s) => Math.max(1, s - 1))}
                            className="text-xs font-navigation uppercase tracking-wider font-semibold text-[#8C4723] hover:underline cursor-pointer"
                          >
                            {t.backBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 1: PROFILE */}
                {quizStep === 1 && (
                  <div className="space-y-3.5">
                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1c1c18]">
                      {t.step1Title}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {t.step1Opts.map((opt, idx) => (
                        <button
                          key={opt.title}
                          type="button"
                          onClick={() => handleNextStep("profile", opt.title, 2)}
                          className="text-left p-4 bg-white border border-[#1c1c18]/18 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all flex flex-col justify-between group cursor-pointer min-h-[104px] shadow-2xs"
                        >
                          <div className="flex items-center justify-between w-full mb-2">
                            <span className="text-[11px] font-bold text-[#8C4723] bg-[#FAF6F0] group-hover:bg-white/20 group-hover:text-white px-2 py-0.5 border border-[#8C4723]/25 group-hover:border-white/30">
                              0{idx + 1}
                            </span>
                            <span className="material-symbols-outlined text-base text-[#8C4723] group-hover:text-white">
                              arrow_forward
                            </span>
                          </div>
                          <div>
                            <div className="text-[15px] font-semibold text-[#1c1c18] group-hover:text-white mb-0.5 leading-snug">
                              {opt.title}
                            </div>
                            <p className="text-xs sm:text-[13px] text-[#3B312B] group-hover:text-white/90 leading-snug">
                              {opt.desc}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#3B312B] pt-1">
                      <span className="material-symbols-outlined text-sm text-[#8C4723]">verified_user</span>
                      <span>{t.quizNda}</span>
                    </div>
                  </div>
                )}

                {/* STEP 2: SERVICE */}
                {quizStep === 2 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1c1c18]">
                      {t.step2Title}
                    </h3>
                    <div className="space-y-2.5">
                      {t.step2Opts.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleNextStep("solution", opt, 3)}
                          className="w-full text-left p-3.5 bg-white border border-[#1c1c18]/18 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all flex items-center justify-between gap-3 group cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-[11px] font-bold text-[#8C4723] bg-[#FAF6F0] group-hover:bg-white/20 group-hover:text-white px-2 py-0.5 border border-[#8C4723]/25 group-hover:border-white/30 shrink-0">
                              {["A", "B", "C", "D"][idx]}
                            </span>
                            <span className="text-sm font-medium text-[#1c1c18] group-hover:text-white leading-snug">
                              {opt}
                            </span>
                          </div>
                          <span className="material-symbols-outlined text-base text-[#8C4723] group-hover:text-white shrink-0">
                            arrow_forward
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 3: STAGE */}
                {quizStep === 3 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1c1c18]">
                      {t.step3Title}
                    </h3>
                    <div className="space-y-2.5">
                      {t.step3Opts.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleNextStep("stage", opt, 4)}
                          className="w-full text-left p-3.5 bg-white border border-[#1c1c18]/18 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all flex items-center justify-between gap-3 group cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-[11px] font-bold text-[#8C4723] bg-[#FAF6F0] group-hover:bg-white/20 group-hover:text-white px-2 py-0.5 border border-[#8C4723]/25 group-hover:border-white/30 shrink-0">
                              {["A", "B", "C", "D"][idx]}
                            </span>
                            <span className="text-sm font-medium text-[#1c1c18] group-hover:text-white leading-snug">
                              {opt}
                            </span>
                          </div>
                          <span className="material-symbols-outlined text-base text-[#8C4723] group-hover:text-white shrink-0">
                            arrow_forward
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 4: IMMEDIATE RECOMMENDED ROUTE + CONTACT CAPTURE */}
                {quizStep === 4 && (
                  <form onSubmit={handleQuizSubmit} className="space-y-4">
                    {/* Instant Personalized Route Value Box */}
                    <div className="bg-[#FAF6F0] border-l-4 border-[#8C4723] p-3.5 space-y-1.5">
                      <div className="font-navigation text-[11px] uppercase tracking-[0.16em] font-bold text-[#8C4723]">
                        {routeSummary.badge}
                      </div>
                      <p className="text-[13px] sm:text-sm text-[#1c1c18] leading-snug">
                        {routeSummary.focus}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {quizAnswers.profile && (
                          <span className="bg-white border border-[#1c1c18]/15 px-2 py-0.5 text-[11px] font-medium text-[#3B312B]">
                            {quizAnswers.profile}
                          </span>
                        )}
                        {quizAnswers.stage && (
                          <span className="bg-white border border-[#1c1c18]/15 px-2 py-0.5 text-[11px] font-medium text-[#3B312B]">
                            {quizAnswers.stage}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="font-serif text-lg font-semibold text-[#1c1c18]">
                      {t.step4Title}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        required
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder={t.fieldName}
                        className="w-full bg-white border border-[#1c1c18]/22 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18]"
                      />
                      <input
                        required
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder={t.fieldEmail}
                        className="w-full bg-white border border-[#1c1c18]/22 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18]"
                      />
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <select
                        value={contactForm.lada}
                        onChange={(e) => setContactForm((p) => ({ ...p, lada: e.target.value }))}
                        aria-label="Country code"
                        className="col-span-5 sm:col-span-4 bg-white border border-[#1c1c18]/22 focus:border-[#8C4723] focus:outline-none px-2 py-2.5 text-xs sm:text-sm text-[#1c1c18]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={`${c.code}-${c.label}`} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        type="tel"
                        value={contactForm.phone}
                        onChange={(e) =>
                          setContactForm((p) => ({ ...p, phone: e.target.value.replace(/[^\d\s-]/g, "") }))
                        }
                        placeholder={t.fieldPhone}
                        className="col-span-7 sm:col-span-8 bg-white border border-[#1c1c18]/22 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18]"
                      />
                    </div>

                    <input
                      type="text"
                      value={contactForm.company}
                      onChange={(e) => setContactForm((p) => ({ ...p, company: e.target.value }))}
                      placeholder={t.fieldCompany}
                      className="w-full bg-white border border-[#1c1c18]/22 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18]"
                    />

                    {/* Invisible Honeypot */}
                    <div className="hidden" aria-hidden="true">
                      <input
                        type="text"
                        tabIndex="-1"
                        autoComplete="off"
                        value={contactForm.fax_website}
                        onChange={(e) => setContactForm((p) => ({ ...p, fax_website: e.target.value }))}
                      />
                    </div>

                    <TurnstileWidget
                      theme="light"
                      onVerify={handleQuizVerify}
                      onExpire={handleQuizExpire}
                    />

                    {quizError && (
                      <div className="p-2.5 bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm">
                        {quizError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmittingQuiz}
                      className="w-full bg-[#8C4723] hover:bg-[#70371a] text-white font-navigation text-xs uppercase tracking-[0.2em] font-bold py-4 px-5 transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
                    >
                      {isSubmittingQuiz ? t.quizSubmitting : t.quizSubmitBtn}
                    </button>

                    <div className="flex items-center justify-center gap-1.5 text-xs text-[#3B312B] text-center">
                      <span className="material-symbols-outlined text-sm text-[#8C4723]">lock</span>
                      <span>{t.quizNda}</span>
                    </div>
                  </form>
                )}

                {/* STEP 5: POST-QUALIFICATION SUCCESS + OPTIONAL CAL.COM UNLOCK */}
                {quizStep === 5 && (
                  <div className="py-4 text-center space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      <span className="material-symbols-outlined text-3xl text-emerald-700">verified</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[#1c1c18]">{t.quizSuccessTitle}</h3>
                    <p className="text-sm sm:text-[15px] text-[#3B312B] leading-relaxed max-w-md mx-auto">
                      {t.quizSuccessDesc}
                    </p>

                    <div className="space-y-2.5 pt-2">
                      {showScheduler && (
                        <button
                          type="button"
                          onClick={() => setShowPostQuizCal((prev) => !prev)}
                          className="w-full bg-[#8C4723] hover:bg-[#70371a] text-white font-navigation text-xs uppercase tracking-[0.18em] font-bold py-3.5 px-4 transition-all cursor-pointer"
                        >
                          {showPostQuizCal ? t.quizHideCalBtn : t.quizUnlockCalBtn}
                        </button>
                      )}

                      {showScheduler && showPostQuizCal && (
                        <div className="bg-white border border-[#1c1c18]/15 p-3 text-left space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#1c1c18]">
                              {isEs ? "Calendario Técnico · 30 min" : "Technical Calendar · 30 min"}
                            </span>
                            <a
                              href="https://cal.com/internationalcasaloy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#8C4723] font-semibold hover:underline"
                            >
                              {t.quizCalExternal}
                            </a>
                          </div>
                          <div id="cal-inline-post-quiz" className="w-full h-[460px]" />
                        </div>
                      )}

                      <a
                        href={buildWhatsappUrl(
                          isEs
                            ? `Hola, acabo de completar el diagnóstico B2B de Casa Loy (${quizAnswers.profile} - ${quizAnswers.solution}). Mi nombre es ${contactForm.name}.`
                            : `Hi, I just completed Casa Loy's B2B diagnostic (${quizAnswers.profile} - ${quizAnswers.solution}). My name is ${contactForm.name}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackLeadConversion("post_quiz_whatsapp", { language: lang })}
                        className="w-full inline-flex items-center justify-center gap-2 border border-[#1c1c18]/25 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] font-navigation text-xs uppercase tracking-[0.18em] font-bold py-3 px-4 transition-all"
                      >
                        <span className="material-symbols-outlined text-base">chat</span>
                        <span>{t.quizWaFollowup}</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="text-xs text-[#8C4723] underline underline-offset-4 cursor-pointer font-navigation uppercase tracking-wider pt-2"
                    >
                      {t.quizReset}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §2. INSTANT AUTHORITY STRIP (5 VERIFIED KPIS + 4 OFFICIAL CERTIFICATIONS)
          ===================================================================== */}
      <section className="bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 text-center">
            {t.metrics.map((m, idx) => (
              <div key={idx} className="px-2">
                <div className="font-serif text-2xl sm:text-[26px] font-bold text-[#8C4723] leading-none">
                  {m.val}
                </div>
                <div className="font-navigation text-[11px] uppercase tracking-[0.14em] text-[#1c1c18] font-bold mt-1.5">
                  {m.label}
                </div>
                <div className="text-xs text-[#3B312B] mt-0.5">{m.sub}</div>
              </div>
            ))}
          </div>

          {/* Official Certifications Strip (Elevated Above the Fold for Importers & Experts) */}
          <div className="mt-6 pt-5 border-t border-[#1c1c18]/10 flex flex-col lg:flex-row items-center justify-between gap-3">
            <span className="font-navigation text-[11px] uppercase tracking-[0.18em] text-[#3B312B] font-bold text-center lg:text-left">
              {t.certStripLabel}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {t.certBadges.map((cert) => (
                <div
                  key={cert.name}
                  className="inline-flex items-center gap-2 bg-white border border-[#1c1c18]/15 px-3.5 py-1.5"
                >
                  <span className="material-symbols-outlined text-base text-[#8C4723]">workspace_premium</span>
                  <span className="font-serif text-sm font-semibold text-[#1c1c18]">{cert.name}</span>
                  <span className="text-xs text-[#3B312B] hidden sm:inline">· {cert.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §3. PRODUCTION MODELS FOR THE 3 BUYER PROFILES + GEO COMPARISON TABLE
          ===================================================================== */}
      <section id="modelos" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-3xl mb-10">
              <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                {t.modelsEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-tight mb-3">
                {t.modelsTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#3B312B] leading-relaxed">{t.modelsSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {t.models.map((model, idx) => (
              <Reveal key={model.num} delay={idx * 70}>
                <div
                  className={`p-6 sm:p-7 bg-white flex flex-col justify-between h-full relative transition-all duration-300 hover:shadow-xl ${
                    model.featured
                      ? "border-2 border-[#8C4723] shadow-md"
                      : "border border-[#1c1c18]/15 hover:border-[#8C4723]/55"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="font-serif text-2xl font-medium text-[#8C4723]">{model.num}</span>
                      <span
                        className={`font-navigation text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 font-bold ${
                          model.featured
                            ? "bg-[#8C4723] text-white"
                            : "bg-[#F6F2EA] text-[#8C4723] border border-[#1c1c18]/10"
                        }`}
                      >
                        {model.badge}
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl font-semibold text-[#1c1c18] mb-2 leading-snug">
                      {model.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#3B312B] leading-relaxed mb-4">
                      {model.idealFor}
                    </p>

                    <div className="bg-[#FAF6F0] border-l-2 border-[#8C4723] px-3.5 py-2.5 text-[13px] font-medium text-[#1c1c18] mb-5">
                      {model.scopeNote}
                    </div>

                    <ul className="space-y-3 mb-6">
                      {model.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2.5 text-sm text-[#3B312B] leading-snug">
                          <span className="text-[#8C4723] font-bold mt-0.5 shrink-0">✓</span>
                          <span>
                            <strong className="font-semibold text-[#1c1c18]">{b.lead}</strong> {b.body}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5 pt-4 border-t border-[#1c1c18]/10">
                    <button
                      type="button"
                      onClick={() =>
                        jumpToDiagnostic({
                          profile: model.profileKey,
                          solution: model.solutionKey,
                          targetStep: 3
                        })
                      }
                      className={`w-full font-navigation text-xs uppercase tracking-[0.18em] font-bold py-3.5 px-4 transition-all cursor-pointer ${
                        model.featured
                          ? "bg-[#8C4723] hover:bg-[#70371a] text-white shadow-sm"
                          : "bg-transparent border border-[#8C4723] text-[#8C4723] hover:bg-[#8C4723] hover:text-white"
                      }`}
                    >
                      {model.cta}
                    </button>
                    {model.secondaryLink && (
                      <Link
                        to={model.secondaryLink.to}
                        className="block text-center text-xs sm:text-[13px] font-medium text-[#3B312B] hover:text-[#8C4723] underline underline-offset-4 pt-1"
                      >
                        {model.secondaryLink.label}
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Semantic HTML Comparison Table (High Scannability for Buyers + High Citation Rate for GEO/AI) */}
          <Reveal delay={100}>
            <div className="mt-10 bg-white border border-[#1c1c18]/15 p-5 sm:p-7">
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1c1c18] mb-4">
                {t.compTitle}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b-2 border-[#8C4723] bg-[#FAF6F0]">
                      {t.compHeaders.map((h, i) => (
                        <th
                          key={h}
                          className={`py-3 px-3.5 font-navigation text-[11px] uppercase tracking-[0.15em] font-bold ${
                            i === 0 ? "text-[#3B312B]" : "text-[#8C4723]"
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.compRows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-[#1c1c18]/10 last:border-b-0">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-3 px-3.5 text-sm leading-snug ${
                              cIdx === 0 ? "font-semibold text-[#1c1c18] bg-[#FCF9F3]/60" : "text-[#3B312B]"
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          §4. WHY CASA LOY — 4 RISKS ELIMINATED (MOVED ABOVE THE 9 STATIONS!)
          ===================================================================== */}
      <section id="por-que-casa-loy" className="py-14 md:py-20 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-3xl mb-10">
              <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                {t.whyEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-tight mb-3">
                {t.whyTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#3B312B] leading-relaxed">{t.whySub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.risks.map((item, idx) => (
              <Reveal key={item.num} delay={idx * 60}>
                <div className="p-6 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723]/55 transition-all h-full">
                  <span className="font-serif text-3xl font-light text-[#8C4723] block mb-2.5">{item.num}</span>
                  <h3 className="font-serif text-xl font-semibold text-[#1c1c18] mb-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[#3B312B] leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Direct Distillery vs Brokers Callout */}
          <div className="mt-8 bg-[#1C1A19] text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-l-4 border-[#8C4723]">
            <div className="space-y-1.5 max-w-2xl">
              <h3 className="font-serif text-xl sm:text-2xl font-medium text-white">
                {t.directBannerTitle}
              </h3>
              <p className="text-sm sm:text-[15px] text-white/85 leading-relaxed">
                {t.directBannerDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => jumpToDiagnostic()}
              className="shrink-0 bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs uppercase tracking-[0.18em] font-bold px-6 py-3.5 transition-all cursor-pointer"
            >
              {t.directBannerCta}
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §5. HOW WE WORK — 7 CLEAR PHASES (MOVED ABOVE THE 9 STATIONS!)
          ===================================================================== */}
      <section id="proceso" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-3xl mb-10">
              <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                {t.processEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-tight mb-3">
                {t.processTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#3B312B] leading-relaxed">{t.processSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
            {t.processSteps.map((step, idx) => (
              <div
                key={step.num}
                className={`p-4 sm:p-5 bg-white border text-left flex flex-col justify-between ${
                  idx === 6 ? "border-[#8C4723] bg-[#FAF6F0]" : "border-[#1c1c18]/15"
                }`}
              >
                <span className="font-navigation text-[11px] text-[#8C4723] font-bold uppercase tracking-widest mb-2.5 block">
                  {isEs ? "FASE" : "PHASE"} {step.num}
                </span>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#1c1c18] mb-1.5 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-[13px] sm:text-sm text-[#3B312B] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 bg-[#FAF6F0] border border-[#1c1c18]/12 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="font-serif text-lg sm:text-xl text-[#1c1c18]">{t.processCtaPrompt}</p>
            <button
              type="button"
              onClick={() => jumpToDiagnostic()}
              className="shrink-0 bg-[#8C4723] hover:bg-[#70371a] text-white font-navigation text-xs uppercase tracking-[0.18em] font-bold px-5 py-3 transition-all cursor-pointer"
            >
              {t.processCtaBtn}
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §6. INSIDE CASA LOY — 9 REAL DISTILLERY STATIONS (PROOF FOR EXPERTS)
          ===================================================================== */}
      <section id="infraestructura" className="py-14 md:py-20 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
              <div>
                <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                  {t.insideEyebrow}
                </span>
                <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-tight">
                  {t.insideTitle}
                </h2>
              </div>
              <p className="text-[15px] text-[#3B312B] leading-relaxed max-w-lg">{t.insideSub}</p>
            </div>

            {/* Quick Route Shortcuts for Both Beginners & Experts */}
            <div className="flex flex-wrap gap-2.5 mb-5">
              <button
                type="button"
                onClick={() => {
                  setActiveStation(3);
                  setActiveStationImage(0);
                }}
                className="inline-flex items-center gap-1.5 bg-white border border-[#1c1c18]/20 hover:border-[#8C4723] text-xs font-navigation font-semibold uppercase tracking-wider text-[#1c1c18] hover:text-[#8C4723] px-3.5 py-2 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm text-[#8C4723]">local_fire_department</span>
                <span>{t.insideShortcutCraft}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveStation(5);
                  setActiveStationImage(2);
                }}
                className="inline-flex items-center gap-1.5 bg-white border border-[#1c1c18]/20 hover:border-[#8C4723] text-xs font-navigation font-semibold uppercase tracking-wider text-[#1c1c18] hover:text-[#8C4723] px-3.5 py-2 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm text-[#8C4723]">precision_manufacturing</span>
                <span>{t.insideShortcutScale}</span>
              </button>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="relative w-full aspect-[16/10] sm:aspect-[2.3/1] max-h-[430px] overflow-hidden border border-[#1c1c18]/15 shadow-md bg-black group mb-4">
              {(() => {
                const currentStation = stations[activeStation];
                const currentImgObj = currentStation.images?.[activeStationImage] || currentStation.images[0];
                return (
                  <>
                    <img
                      key={`${activeStation}-${activeStationImage}`}
                      src={currentImgObj.src}
                      alt={currentImgObj.label || currentStation.name}
                      className="w-full h-full object-cover brightness-[0.72] transition-all duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/40 to-transparent" />

                    {currentStation.images.length > 1 && (
                      <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-20 flex flex-wrap items-center gap-1.5 bg-black/70 backdrop-blur-md p-1 border border-white/20">
                        {currentStation.images.map((imgItem, imgIdx) => (
                          <button
                            key={imgIdx}
                            type="button"
                            onClick={() => setActiveStationImage(imgIdx)}
                            className={`px-3 py-1.5 font-navigation text-[10px] sm:text-[11px] uppercase tracking-wider transition-all cursor-pointer ${
                              activeStationImage === imgIdx
                                ? "bg-[#8C4723] text-white font-bold"
                                : "text-white/80 hover:text-white hover:bg-white/10"
                            }`}
                          >
                            {imgItem.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {currentStation.images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveStationImage((prev) =>
                              prev === 0 ? currentStation.images.length - 1 : prev - 1
                            )
                          }
                          aria-label="Previous Image"
                          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center bg-black/60 hover:bg-[#8C4723] text-white border border-white/25 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">arrow_back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveStationImage((prev) =>
                              prev === currentStation.images.length - 1 ? 0 : prev + 1
                            )
                          }
                          aria-label="Next Image"
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center bg-black/60 hover:bg-[#8C4723] text-white border border-white/25 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">arrow_forward</span>
                        </button>
                      </>
                    )}

                    <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3 z-10">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-navigation text-[11px] text-white uppercase tracking-[0.18em] bg-[#8C4723] px-3 py-0.5 font-semibold">
                            {currentImgObj.copperTag}
                          </span>
                          <span className="font-navigation text-[11px] text-white uppercase tracking-wider bg-white/15 backdrop-blur-md px-2.5 py-0.5 border border-white/25">
                            {currentImgObj.whiteTag}
                          </span>
                        </div>
                        <p className="text-white/95 leading-relaxed text-sm sm:text-[15px] max-w-xl">
                          {currentImgObj.desc}
                        </p>
                      </div>
                      <div className="hidden sm:flex flex-col gap-1.5 items-end">
                        {currentImgObj.specs.map((spec, sIdx) => (
                          <span
                            key={sIdx}
                            className="font-navigation text-[11px] uppercase tracking-wider text-white bg-white/15 backdrop-blur-md px-2.5 py-0.5 border border-white/25"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </Reveal>

          {/* 9 Station Selector Buttons */}
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
            {stations.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setActiveStation(idx);
                  setActiveStationImage(0);
                }}
                className={`text-left p-2.5 sm:p-3 border transition-all cursor-pointer ${
                  activeStation === idx
                    ? "bg-[#8C4723] border-[#8C4723] text-white shadow-sm"
                    : "bg-white border-[#1c1c18]/15 hover:border-[#8C4723] text-[#3B312B]"
                }`}
              >
                <span
                  className={`font-navigation text-[10px] font-bold block ${
                    activeStation === idx ? "text-[#ffdbc7]" : "text-[#8C4723]"
                  }`}
                >
                  {s.num || "✦"}
                </span>
                <div className="font-serif text-sm font-medium truncate">{s.tag}</div>
              </button>
            ))}
          </div>

          {/* SEO/GEO DOM Summary: Ensures all 9 stations' technical specs remain indexable by Search & AI crawlers */}
          <details className="mt-4 bg-white border border-[#1c1c18]/12 p-4">
            <summary className="cursor-pointer font-navigation text-xs uppercase tracking-[0.16em] font-bold text-[#8C4723]">
              {isEs
                ? "Ver ficha técnica resumida de las 9 estaciones de Casa Loy (NOM 1633)"
                : "View full technical summary of Casa Loy's 9 in-house stations (NOM 1633)"}
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-3 border-t border-[#1c1c18]/10">
              {stations.map((st, idx) => (
                <div key={idx} className="text-xs sm:text-[13px] text-[#3B312B] space-y-1">
                  <div className="font-serif text-sm font-semibold text-[#1c1c18]">
                    {st.num ? `${st.num}. ` : ""}
                    {st.name}
                  </div>
                  <p className="leading-snug">{st.images.map((im) => `${im.label}: ${im.desc}`).join(" ")}</p>
                </div>
              ))}
            </div>
          </details>

          {/* Mid-Page Conversion Nudge */}
          <div className="mt-6 bg-white border border-[#1c1c18]/15 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="font-serif text-lg sm:text-xl text-[#1c1c18]">{t.insideCtaPrompt}</p>
            <button
              type="button"
              onClick={() => jumpToDiagnostic()}
              className="shrink-0 bg-[#8C4723] hover:bg-[#70371a] text-white font-navigation text-xs uppercase tracking-[0.18em] font-bold px-5 py-3.5 transition-all cursor-pointer"
            >
              {t.insideCtaBtn}
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §7. SUSTAINABILITY & CERTIFICATIONS DETAIL (COMMERCIAL ADVANTAGE)
          ===================================================================== */}
      <section id="certificaciones" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-3xl mb-10">
              <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                {t.sustEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-tight mb-3">
                {t.sustTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#3B312B] leading-relaxed">{t.sustSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sustainability Column */}
            <div className="bg-white border border-[#1c1c18]/15 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#1c1c18]/10 pb-3">
                <span className="font-navigation text-[11px] uppercase tracking-[0.22em] text-[#8C4723] font-bold">
                  {isEs ? "Economía Circular & ESG" : "Circular Economy & ESG"}
                </span>
                <span className="font-navigation text-[10px] uppercase text-emerald-800 bg-emerald-50 px-2.5 py-0.5 border border-emerald-200 font-bold">
                  {isEs ? "Operación Real" : "Verified Operations"}
                </span>
              </div>

              {[
                {
                  img: "/Paneles Solares.webp",
                  title: isEs ? "Energía Solar Fotovoltaica" : "Photovoltaic Solar Energy",
                  desc: isEs
                    ? "Generación de energía limpia en planta para reducir emisiones de CO₂ y respaldar el perfil sustentable de tu marca."
                    : "Clean solar arrays powering distillery facilities to lower CO₂ footprint and support your brand's ESG story."
                },
                {
                  img: "/Compostaje.webp",
                  title: isEs ? "Composta de Vinazas y Bagazo" : "Vinazas & Bagasse Composting",
                  desc: isEs
                    ? "Transformación del 100% de subproductos orgánicos en bio-composta para regenerar nuestros campos de agave."
                    : "100% organic upcycling converting vinazas and agave fibers into bio-compost for our estate agave soil."
                },
                {
                  img: "/Empleado Jimador Casa Loy Tequilera.webp",
                  title: isEs ? "Desarrollo Social en Ayotlán" : "Fair Labor & Community",
                  desc: isEs
                    ? "Contratación formal, capacitación técnica y bienestar para las familias agaveras de Los Altos de Jalisco."
                    : "Formal employment, technical training, and long-term well-being for Highland jimador families."
                }
              ].map((s) => (
                <div key={s.title} className="flex gap-4 p-3.5 bg-[#FAF8F5] border border-[#1c1c18]/10">
                  <img src={s.img} alt={s.title} className="w-16 h-16 object-cover shrink-0" />
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#1c1c18]">{s.title}</h3>
                    <p className="text-sm text-[#3B312B] leading-relaxed mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Certifications Column */}
            <div className="bg-white border border-[#1c1c18]/15 p-6 space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#1c1c18]/10 pb-3">
                <span className="font-navigation text-[11px] uppercase tracking-[0.22em] text-[#8C4723] font-bold">
                  {isEs ? "Certificaciones Oficiales" : "Official Certifications"}
                </span>
                <span className="font-navigation text-[10px] uppercase text-[#8C4723] bg-[#FAF6F0] px-2.5 py-0.5 border border-[#8C4723]/30 font-bold">
                  CRT · USDA · EU · KMD
                </span>
              </div>

              {[
                {
                  name: "NOM 1633 · CRT",
                  tag: isEs ? "Denominación Oficial" : "Official Origin",
                  desc: isEs
                    ? "Destilería verificada ante el Consejo Regulador del Tequila con expedición directa de certificados de exportación."
                    : "CRT-authorized distillery issuing authentic origin certificates and export customs clearance."
                },
                {
                  name: "USDA Organic",
                  tag: isEs ? "Mercado EE.UU." : "US Market",
                  desc: isEs
                    ? "Certificación orgánica para acceso directo a cadenas premium y retail especializado en Norteamérica."
                    : "Accredited organic certification enabling entry into top-tier US grocery and spirits channels."
                },
                {
                  name: isEs ? "Orgánico Unión Europea" : "EU Organic",
                  tag: isEs ? "27 Países UE + Suiza" : "27 EU Nations + CH",
                  desc: isEs
                    ? "Equivalencia orgánica oficial para importación sin trabas en los 27 países de la Unión Europea y Suiza."
                    : "Official European organic equivalence for seamless export across all 27 EU member states and Switzerland."
                },
                {
                  name: "KMD Kosher",
                  tag: isEs ? "Pureza Global" : "Global Purity",
                  desc: isEs
                    ? "Auditoría sanitaria y pureza certificada para canales Kosher y distribución internacional especializada."
                    : "Accredited Kosher supervision opening high-value specialized retail and global distribution."
                }
              ].map((cert) => (
                <div key={cert.name} className="p-4 bg-[#FAF8F5] border border-[#1c1c18]/10">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="font-serif text-lg font-semibold text-[#1c1c18]">{cert.name}</h3>
                    <span className="font-navigation text-[10px] uppercase tracking-wider font-bold text-[#8C4723] bg-white px-2.5 py-0.5 border border-[#8C4723]/25 shrink-0">
                      {cert.tag}
                    </span>
                  </div>
                  <p className="text-sm text-[#3B312B] leading-relaxed">{cert.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §8. HUMAN AUTHORITY — DIRECT LEADERSHIP (ROUTED TO DIAGNOSTIC, NO COLD WA LEAK)
          ===================================================================== */}
      <section id="equipo" className="py-14 md:py-20 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-3xl mb-10">
              <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                {t.teamEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-tight mb-3">
                {t.teamTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#3B312B] leading-relaxed">{t.teamSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                name: "Luis Loy Bermudez",
                role: isEs
                  ? "Director de Marcas Privadas y Tequila a Granel"
                  : "Head of Private Labels & Bulk Tequila",
                region: isEs ? "EE.UU., Canadá & Exportación Global" : "US, Canada & Global Export",
                photo: "/luis-loy-bermudez.webp",
                email: "luisloyb@casaloy.com",
                vcardPath: "/contact/lelb"
              },
              {
                name: "Fernanda Quintana",
                role: isEs
                  ? "Ejecutiva Clave — Marcas Privadas, Granel & Mercados Emergentes"
                  : "KAE — Private Labels, Bulk & Emerging Markets",
                region: isEs ? "México, LATAM & Europa" : "Mexico, LATAM & Europe",
                photo: "/fernanda-quintana.webp",
                email: "fquintana@casaloy.com",
                vcardPath: "/contact/mfqm"
              }
            ].map((exec) => (
              <div
                key={exec.email}
                className="bg-white border border-[#1c1c18]/15 p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5 shadow-2xs hover:border-[#8C4723]/55 transition-all"
              >
                <img
                  src={exec.photo}
                  alt={exec.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 object-cover object-top border border-[#8C4723]/30 shrink-0"
                />
                <div className="flex-1 text-center sm:text-left space-y-2.5">
                  <div>
                    <span className="inline-block font-navigation text-[10px] uppercase tracking-[0.18em] text-[#8C4723] bg-[#FAF6F0] border border-[#8C4723]/25 px-2.5 py-0.5 font-bold mb-1.5">
                      {exec.region}
                    </span>
                    <h3 className="font-serif text-2xl font-semibold text-[#1c1c18]">{exec.name}</h3>
                    <p className="text-sm text-[#3B312B] font-medium">{exec.role}</p>
                  </div>
                  <div className="text-xs sm:text-sm text-[#3B312B] font-mono">
                    <a href={`mailto:${exec.email}`} className="hover:text-[#8C4723] underline underline-offset-2">
                      {exec.email}
                    </a>
                  </div>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => jumpToDiagnostic()}
                      className="inline-flex items-center gap-1.5 bg-[#8C4723] hover:bg-[#70371a] text-white font-navigation text-[11px] uppercase tracking-wider font-bold px-4 py-2.5 transition-all cursor-pointer"
                    >
                      <span>{t.teamPrimaryCta}</span>
                    </button>
                    <Link
                      to={exec.vcardPath}
                      className="inline-flex items-center gap-1.5 border border-[#1c1c18]/20 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] font-navigation text-[11px] uppercase tracking-wider font-bold px-4 py-2.5 transition-all"
                    >
                      <span>{t.teamCardCta}</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          §9. B2B FAQS (ALL CATEGORIES & ANSWERS PRESENT IN DOM FOR SEO & GEO)
          ===================================================================== */}
      <section id="faqs-b2b" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-4xl mx-auto px-6 text-left">
          <Reveal>
            <div className="mb-8">
              <span className="font-navigation text-xs text-[#8C4723] uppercase tracking-[0.28em] font-bold block mb-2">
                {t.faqEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,42px)] font-light text-[#1c1c18] leading-tight mb-2.5">
                {t.faqTitle}
              </h2>
              <p className="text-[15px] sm:text-base text-[#3B312B] leading-relaxed">{t.faqSub}</p>
            </div>
          </Reveal>

          <div className="flex flex-wrap gap-2 mb-6 border-b border-[#1c1c18]/12 pb-3.5" role="tablist">
            {[
              { key: "founders", label: t.tabFounders },
              { key: "existing", label: t.tabExisting },
              { key: "bulk", label: t.tabBulk }
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeFaqTab === tab.key}
                onClick={() => {
                  setActiveFaqTab(tab.key);
                  setOpenFaqKey(`${tab.key}-0`);
                }}
                className={`font-navigation text-[11px] uppercase tracking-[0.18em] px-4 py-2.5 transition-all cursor-pointer ${
                  activeFaqTab === tab.key
                    ? "bg-[#8C4723] text-white font-bold"
                    : "bg-white border border-[#1c1c18]/18 text-[#3B312B] hover:border-[#8C4723]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* All FAQ categories rendered in DOM (toggled via CSS hidden so crawlers & LLMs read 100%) */}
          {Object.entries(faqData).map(([catKey, items]) => (
            <div key={catKey} className={activeFaqTab === catKey ? "space-y-2.5" : "hidden"}>
              {items.map((item, idx) => {
                const itemKey = `${catKey}-${idx}`;
                const isOpen = openFaqKey === itemKey;
                return (
                  <div key={itemKey} className="bg-white border border-[#1c1c18]/15 px-5 py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqKey(isOpen ? "" : itemKey)}
                      className="w-full flex items-center justify-between text-left font-serif text-lg sm:text-xl font-medium text-[#1c1c18] hover:text-[#8C4723] cursor-pointer"
                    >
                      <span className="pr-4 leading-snug">{item.q}</span>
                      <span className="text-[#8C4723] text-2xl font-light shrink-0">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    <div
                      className={
                        isOpen
                          ? "text-sm sm:text-[15px] text-[#3B312B] leading-relaxed mt-3 pt-3 border-t border-[#1c1c18]/10"
                          : "hidden"
                      }
                    >
                      <p>{item.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          §10. CLOSING CONVERSION BANNER (SINGLE FOCUSED CTA TO DIAGNOSTIC)
          ===================================================================== */}
      <section className="py-16 md:py-22 bg-[#1C1A19] text-white border-t border-[#8C4723]/40">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-5">
          <span className="font-navigation text-xs uppercase tracking-[0.28em] text-[#FDA377] font-bold block">
            {t.finalCtaEyebrow}
          </span>
          <h2 className="font-serif text-[clamp(28px,3.6vw,44px)] font-light leading-tight">
            {t.finalCtaTitle}
          </h2>
          <p className="text-[15px] sm:text-base text-white/85 leading-relaxed max-w-2xl mx-auto">
            {t.finalCtaDesc}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => jumpToDiagnostic()}
              className="w-full sm:w-auto bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs uppercase tracking-[0.2em] font-bold px-8 py-4 transition-all cursor-pointer shadow-lg"
            >
              {t.finalCtaBtn1}
            </button>
            <Link
              to={isEs ? "/granel" : "/bulk"}
              className="w-full sm:w-auto inline-flex items-center justify-center border border-white/35 hover:border-[#FDA377] hover:text-[#FDA377] text-white font-navigation text-xs uppercase tracking-[0.2em] font-bold px-8 py-4 transition-all"
            >
              {t.finalCtaBtn2}
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MOBILE STICKY CONVERSION BAR (SINGLE FOCUSED DIAGNOSTIC CTA)
          ===================================================================== */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#1C1A19]/95 backdrop-blur-md border-t border-white/15 px-4 py-3 shadow-2xl">
        <button
          type="button"
          onClick={() => jumpToDiagnostic()}
          className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs uppercase tracking-[0.18em] font-bold py-3.5 text-center cursor-pointer"
        >
          {t.stickyBtn}
        </button>
      </div>
    </div>
  );
}
