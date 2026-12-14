import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import TurnstileWidget from "../components/TurnstileWidget";

// Intersection Observer Reveal Component matching site transitions
function Reveal({ children, className = "", delay = 0, duration = 700 }) {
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
  // 1. UNIFIED HERO DIAGNOSTIC QUIZ (4 STEPS + POST-QUALIFICATION CAL.COM)
  // =========================================================================
  const [quizStep, setQuizStep] = useState(1);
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
    fax_website: ""
  });
  const [quizTurnstile, setQuizTurnstile] = useState("");
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [showPostQuizCal, setShowPostQuizCal] = useState(false);

  useEffect(() => {
    setContactForm((prev) => ({ ...prev, lada: isEs ? "52" : "1" }));
  }, [isEs]);

  const handleQuizVerify = useCallback((token) => setQuizTurnstile(token), []);
  const handleQuizExpire = useCallback(() => setQuizTurnstile(""), []);

  const handleNextStep = (field, value, nextStep) => {
    setQuizAnswers((prev) => ({ ...prev, [field]: value }));
    setQuizStep(nextStep);
  };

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
          ? "Ingresa tu nombre, correo y teléfono para poder contactarte."
          : "Please enter your name, email, and phone number."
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
              ? "No pudimos enviar tu diagnóstico. Intenta nuevamente."
              : "We couldn't submit your diagnostic. Please try again.")
        );
      }
    } catch (error) {
      console.error("Error submitting diagnostic:", error);
      setQuizError(
        isEs ? "Error de conexión. Intenta de nuevo." : "Connection issue. Please try again."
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

  // Concise, factual route summary shown in Step 4
  const getRecommendedRouteSummary = () => {
    const sol = (quizAnswers.solution || "").toLowerCase();
    const prof = (quizAnswers.profile || "").toLowerCase();

    if (sol.includes("granel") || sol.includes("bulk") || prof.includes("granel") || prof.includes("bulk")) {
      return isEs
        ? { badge: "Ruta sugerida · Tequila a Granel", focus: "100% Agave o Mixto en IBC Totes 1,000L o autotanques con certificado CRT y cromatografía." }
        : { badge: "Suggested Path · Bulk Tequila", focus: "100% Agave or Mixto in 1,000L IBC totes or tankers with CRT certificates & lab COA." };
    }
    if (sol.includes("cambio") || sol.includes("igualaci") || sol.includes("switch") || prof.includes("existente") || prof.includes("existing")) {
      return isEs
        ? { badge: "Ruta sugerida · Cambio de Destilería", focus: "Igualación exacta en laboratorio por cromatografía, lotes puente y transferencia ante el CRT." }
        : { badge: "Suggested Path · Distillery Transfer", focus: "In-house gas chromatography liquid matching, buffer inventory, and guided CRT transfer." };
    }
    if (sol.includes("co-packing") || sol.includes("envasado") || sol.includes("bottling")) {
      return isEs
        ? { badge: "Ruta sugerida · Envasado & Co-Packing", focus: "Tanques dedicados TEN-01 (20,000+ L), línea automatizada e inspección en mesa lumínica." }
        : { badge: "Suggested Path · Co-Packing & Bottling", focus: "Dedicated TEN-01 tanks (20,000+ L), automated bottling, and light-table optical QA." };
    }
    return isEs
      ? { badge: "Ruta sugerida · Marca Privada Llave en Mano", focus: "Formulación exclusiva bajo NDA, trámites CRT/IMPI/TTB, insumos y envasado de exportación." }
      : { badge: "Suggested Path · Turnkey Private Label", focus: "Exclusive Tasting Lab profiling under NDA, CRT/TTB compliance, packaging, and export bottling." };
  };

  // =========================================================================
  // 2. INFRASTRUCTURE, FAQS & POST-QUALIFICATION CAL.COM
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
        styles: { branding: { brandColor: "#8C4723" } },
        hideEventTypeDetails: false,
        layout: "month_view"
      });
    }
  }, [showScheduler, quizStep, showPostQuizCal]);

  // =========================================================================
  // 3. CONCISE EDITORIAL BILINGUAL DICTIONARY (CASA LOY TONE · ZERO FLUFF)
  // =========================================================================
  const content = {
    es: {
      // §1 Hero (Clean, cinematic, airy)
      heroEyebrow: "DESTILERÍA FAMILIAR · NOM 1633 · LOS ALTOS DE JALISCO",
      heroH1Line1: "Crea o Escala tu",
      heroH1Line2: "Marca de Tequila",
      heroItalic: "Directo con destilería. Sin intermediarios.",
      heroDesc:
        "Marca privada llave en mano, cambio de destilería y tequila a granel respaldados por 3,600 hectáreas de agave propio y acompañamiento ante CRT, IMPI y TTB.",
      heroLinkModels: "Ver rutas de producción ↓",
      heroLinkProcess: "Ver el proceso ↓",

      // Hero Diagnostic Card (Editorial Ivory)
      quizEyebrow: "DIAGNÓSTICO DE PROYECTO",
      quizTitle: "Cuéntanos tu proyecto en 3 pasos para contactarte con la ruta adecuada",
      quizNda: "Confidencial bajo NDA · Exclusivo proyectos comerciales B2B",
      backBtn: "← Anterior",
      step1Title: "1. ¿Cuál describe mejor tu situación?",
      step1Opts: [
        { title: "Nueva Marca", desc: "Crear mi marca desde cero" },
        { title: "Marca Existente", desc: "Cambiar o mejorar destilería" },
        { title: "Distribuidor / Importador", desc: "Marca propia para mi red" },
        { title: "Tequila a Granel", desc: "IBC totes o autotanques" }
      ],
      step2Title: "2. ¿Qué servicio necesitas?",
      step2Opts: [
        "Marca Privada Llave en Mano",
        "Igualación de Perfil y Cambio de Destilería",
        "Suministro de Tequila a Granel (100% Agave / Mixto)",
        "Envasado & Co-Packing de Exportación"
      ],
      step3Title: "3. ¿En qué etapa se encuentra tu proyecto?",
      step3Opts: [
        "Listo para iniciar producción o transferencia",
        "Planeando lanzamiento comercial",
        "Comparando destilerías para mi marca",
        "Explorando proceso y viabilidad"
      ],
      step4Title: "¿A dónde te contacta nuestro equipo?",
      fieldName: "Nombre completo *",
      fieldEmail: "Correo electrónico *",
      fieldPhone: "Teléfono / WhatsApp *",
      fieldCompany: "Empresa o marca (opcional)",
      quizSubmitBtn: "Enviar y Recibir Contacto →",
      quizSubmitting: "Enviando...",
      quizSuccessTitle: "Diagnóstico Recibido",
      quizSuccessDesc:
        "Nuestro equipo comercial ya tiene el contexto de tu proyecto y te contactará directamente para revisar viabilidad y siguientes pasos.",
      quizUnlockCalBtn: "Agendar Videollamada Técnica (30 min)",
      quizHideCalBtn: "Ocultar calendario",
      quizCalExternal: "Abrir en nueva pestaña ↗",
      quizWaFollowup: "Seguimiento por WhatsApp",
      quizReset: "Nuevo diagnóstico",

      // §2 Trust Strip (Single refined Casa Loy line with ✦)
      trustItems: [
        "NOM 1633 CRT",
        "3,600 Has. Agave Propio",
        "13.5M L Capacidad",
        "1.2M L Cava",
        "20+ Países",
        "USDA · EU Organic · KMD Kosher"
      ],

      // §3 Production Models
      modelsEyebrow: "RUTAS DE PRODUCCIÓN",
      modelsTitle: "Tres Caminos Claros Según tu Etapa",
      modelsSub: "Elige la modalidad que corresponde a tu proyecto.",
      models: [
        {
          num: "01",
          badge: "Nuevas Marcas",
          featured: true,
          title: "Marca Privada Llave en Mano",
          idealFor: "Fundadores y grupos creando una marca desde cero.",
          bullets: [
            "Formulación exclusiva en Tasting Lab",
            "Guía de trámites IMPI, CRT y TTB",
            "Insumos, vidrio y envasado de exportación",
            "100% propiedad de tu fórmula bajo NDA"
          ],
          cta: "Evaluar Marca Privada",
          profileKey: "Nueva Marca",
          solutionKey: "Marca Privada Llave en Mano"
        },
        {
          num: "02",
          badge: "Marcas Activas",
          featured: false,
          title: "Cambio de Destilería",
          idealFor: "Marcas que buscan consistencia, abasto y escala.",
          bullets: [
            "Igualación exacta por cromatografía",
            "Lotes puente sin detener tus ventas",
            "Transferencia oficial ante el CRT",
            "Respaldo de 3,600 Has. de agave propio"
          ],
          cta: "Evaluar Transferencia",
          profileKey: "Marca Existente",
          solutionKey: "Igualación de Perfil y Cambio de Destilería"
        },
        {
          num: "03",
          badge: "Gran Volumen",
          featured: false,
          title: "Granel & Co-Packing",
          idealFor: "Importadores, distribuidores y envasadoras.",
          bullets: [
            "100% Agave o Mixto en IBC 1,000L o pipas",
            "Certificado CRT y cromatografía por lote",
            "Tanques dedicados TEN-01 (20,000+ L)",
            "Inspección óptica en mesa lumínica"
          ],
          cta: "Evaluar Granel / Co-Packing",
          profileKey: "Tequila a Granel",
          solutionKey: "Suministro de Tequila a Granel (100% Agave / Mixto)",
          secondaryLink: { to: "/granel", label: "Ver Tequila a Granel →" }
        }
      ],

      // §4 Why Casa Loy (4 concise cards)
      whyEyebrow: "BLINDAJE OPERATIVO",
      whyTitle: "¿Por Qué Producir Directo en Casa Loy?",
      whySub: "Eliminamos los riesgos clave de iniciar, migrar o escalar una marca de tequila.",
      risks: [
        {
          num: "01",
          title: "Cero bloqueos regulatorios",
          desc: "Acompañamiento real ante CRT, IMPI y TTB para evitar rechazos de etiqueta o aduana."
        },
        {
          num: "02",
          title: "Cambiar sin perder ventas",
          desc: "Replicamos tu perfil por cromatografía in-house y planeamos lotes de seguridad."
        },
        {
          num: "03",
          title: "Abasto propio y escala",
          desc: "3,600 hectáreas (10.8M agaves desde 1992) y 13.5M L anuales sin intermediarios."
        },
        {
          num: "04",
          title: "Exportación a 20+ países",
          desc: "Certificaciones NOM 1633 CRT, USDA Organic, EU Organic y KMD Kosher vigentes."
        }
      ],

      // §5 7-Phase Process (Crisp & scannable)
      processEyebrow: "METODOLOGÍA",
      processTitle: "De la Idea a la Exportación en 7 Fases",
      processSub: "Un camino claro y acompañado de principio a fin.",
      processSteps: [
        { num: "01", title: "Diagnóstico & NDA", desc: "Alcance comercial y confidencialidad." },
        { num: "02", title: "Sesión Técnica", desc: "Ruta de destilación y requisitos." },
        { num: "03", title: "Tasting Lab", desc: "Formulación o igualación de perfil." },
        { num: "04", title: "CRT & TTB", desc: "Registros y aprobación de etiquetas." },
        { num: "05", title: "Producción & QA", desc: "Destilación, cromatografía y envasado." },
        { num: "06", title: "Exportación", desc: "Certificados CRT y despacho." },
        { num: "07", title: "Escala", desc: "Reórdenes y crecimiento continuo." }
      ],

      // §6 Inside Casa Loy
      insideEyebrow: "AYOTLÁN, LOS ALTOS DE JALISCO",
      insideTitle: "Dentro de Casa Loy",
      insideSub: "9 estaciones propias bajo un mismo techo: de la jima artesanal al envasado de exportación.",

      // §7 Sustainability & Certifications
      sustEyebrow: "ESTÁNDARES GLOBALES",
      sustTitle: "Certificaciones & Sustentabilidad",
      sustSub: "Acreditaciones vigentes que respaldan la entrada de tu marca a mercados exigentes.",

      // §8 Team
      teamEyebrow: "TRATO DIRECTO · CERO INTERMEDIARIOS",
      teamTitle: "El Equipo Detrás de tu Proyecto",
      teamSub: "Al completar el diagnóstico, tu proyecto se asigna directamente según tu mercado.",
      teamPrimaryCta: "Iniciar Diagnóstico",
      teamCardCta: "Tarjeta Digital",

      // §9 FAQs
      faqEyebrow: "PREGUNTAS FRECUENTES",
      faqTitle: "Respuestas Claras Antes de Empezar",
      tabFounders: "Nuevas Marcas",
      tabExisting: "Cambio de Destilería",
      tabBulk: "Granel & Normativa",

      // §10 Closing CTA & Sticky Bar
      finalCtaEyebrow: "ORIGEN REAL · NOM 1633",
      finalCtaTitle: "Da el Primer Paso Directo con Destilería",
      finalCtaDesc: "Completa el diagnóstico de 3 pasos y recibe orientación confidencial bajo NDA.",
      finalCtaBtn1: "Iniciar Diagnóstico",
      finalCtaBtn2: "Tequila a Granel",
      stickyBtn: "Iniciar Diagnóstico →"
    },
    en: {
      // §1 Hero
      heroEyebrow: "FAMILY-OWNED DISTILLERY · NOM 1633 · HIGHLANDS OF JALISCO",
      heroH1Line1: "Launch or Scale Your",
      heroH1Line2: "Tequila Brand",
      heroItalic: "Direct with the distillery. Zero brokers.",
      heroDesc:
        "Turnkey private label, seamless distillery transfer, and bulk tequila backed by 3,600 estate agave hectares and guided CRT & US TTB compliance.",
      heroLinkModels: "View production paths ↓",
      heroLinkProcess: "See the process ↓",

      // Hero Diagnostic Card
      quizEyebrow: "B2B PROJECT DIAGNOSTIC",
      quizTitle: "Tell us about your project in 3 steps so we can guide your exact path",
      quizNda: "Protected under NDA · Built for commercial B2B projects",
      backBtn: "← Back",
      step1Title: "1. Which best describes your profile?",
      step1Opts: [
        { title: "New Brand", desc: "Launching from scratch" },
        { title: "Existing Brand", desc: "Switching distillery" },
        { title: "Importer / Distributor", desc: "Own label for my network" },
        { title: "Bulk Tequila", desc: "IBC totes or tankers" }
      ],
      step2Title: "2. What service do you need?",
      step2Opts: [
        "Turnkey Private Label",
        "Liquid Matching & Distillery Switch",
        "Bulk Tequila Supply (100% Agave / Mixto)",
        "Export Co-Packing & Bottling"
      ],
      step3Title: "3. What stage is your project in?",
      step3Opts: [
        "Ready to start production or transfer",
        "Planning commercial launch",
        "Comparing distilleries for my brand",
        "Exploring process & feasibility"
      ],
      step4Title: "Where should our team reach you?",
      fieldName: "Full name *",
      fieldEmail: "Email address *",
      fieldPhone: "Phone / WhatsApp *",
      fieldCompany: "Company or brand (optional)",
      quizSubmitBtn: "Submit & Connect With Team →",
      quizSubmitting: "Submitting...",
      quizSuccessTitle: "Diagnostic Received",
      quizSuccessDesc:
        "Our Private Label & Bulk team has your brief and will reach out directly to walk through feasibility and next steps.",
      quizUnlockCalBtn: "Book a 30-Min Technical Call",
      quizHideCalBtn: "Hide calendar",
      quizCalExternal: "Open in new tab ↗",
      quizWaFollowup: "Follow up on WhatsApp",
      quizReset: "New diagnostic",

      // §2 Trust Strip
      trustItems: [
        "NOM 1633 CRT",
        "3,600 Estate Hectares",
        "13.5M L Capacity",
        "1.2M L Cellar",
        "20+ Countries",
        "USDA · EU Organic · KMD Kosher"
      ],

      // §3 Production Models
      modelsEyebrow: "PRODUCTION PATHS",
      modelsTitle: "Three Clear Models Built for Your Stage",
      modelsSub: "Select the route that fits your commercial goals.",
      models: [
        {
          num: "01",
          badge: "New Brands",
          featured: true,
          title: "Turnkey Private Label",
          idealFor: "Founders and groups launching from scratch.",
          bullets: [
            "Exclusive Tasting Lab formulation",
            "Guided CRT, trademark & US TTB filings",
            "Glass, closures & export bottling",
            "100% formula ownership under NDA"
          ],
          cta: "Evaluate Private Label",
          profileKey: "New Brand",
          solutionKey: "Turnkey Private Label"
        },
        {
          num: "02",
          badge: "Active Brands",
          featured: false,
          title: "Distillery Transfer",
          idealFor: "Existing brands seeking consistency & scale.",
          bullets: [
            "Exact gas chromatography replication",
            "Buffer stock with zero sales disruption",
            "Official CRT brand transfer",
            "Backed by 3,600 estate agave hectares"
          ],
          cta: "Evaluate Transfer",
          profileKey: "Existing Brand",
          solutionKey: "Liquid Matching & Distillery Switch"
        },
        {
          num: "03",
          badge: "High Volume",
          featured: false,
          title: "Bulk & Co-Packing",
          idealFor: "Importers, distributors & bottlers.",
          bullets: [
            "100% Agave or Mixto in 1,000L IBCs or tankers",
            "CRT certificates & lab COA per batch",
            "Dedicated TEN-01 tanks (20,000+ L)",
            "Light-table optical QA inspection"
          ],
          cta: "Evaluate Bulk / Co-Packing",
          profileKey: "Bulk Tequila",
          solutionKey: "Bulk Tequila Supply (100% Agave / Mixto)",
          secondaryLink: { to: "/bulk", label: "Explore Bulk Tequila →" }
        }
      ],

      // §4 Why Casa Loy
      whyEyebrow: "OPERATIONAL CERTAINTY",
      whyTitle: "Why Manufacture Directly at Casa Loy?",
      whySub: "We remove the 4 core bottlenecks of launching, transferring, or scaling a tequila brand.",
      risks: [
        {
          num: "01",
          title: "Zero regulatory blind spots",
          desc: "Guided CRT, trademark, and US TTB filings to avoid label or customs rejections."
        },
        {
          num: "02",
          title: "Switch with zero stockouts",
          desc: "In-house gas chromatography matching paired with planned buffer inventory."
        },
        {
          num: "03",
          title: "Estate supply & scale",
          desc: "3,600 hectares (10.8M agaves since 1992) and 13.5M L capacity without brokers."
        },
        {
          num: "04",
          title: "Export to 20+ markets",
          desc: "Active NOM 1633 CRT, USDA Organic, EU Organic, and KMD Kosher certifications."
        }
      ],

      // §5 7-Phase Process
      processEyebrow: "METHODOLOGY",
      processTitle: "From Concept to Export in 7 Clear Phases",
      processSub: "Structured execution from first tasting to continuous reorders.",
      processSteps: [
        { num: "01", title: "Diagnostic & NDA", desc: "Scope alignment & confidentiality." },
        { num: "02", title: "Technical Review", desc: "Distilling route & requirements." },
        { num: "03", title: "Tasting Lab", desc: "Custom profiling or matching." },
        { num: "04", title: "CRT & TTB", desc: "Regulatory & label approvals." },
        { num: "05", title: "Distilling & QA", desc: "Production, COA & bottling." },
        { num: "06", title: "Export", desc: "CRT clearance & dispatch." },
        { num: "07", title: "Scale Up", desc: "Scheduled reorders & growth." }
      ],

      // §6 Inside Casa Loy
      insideEyebrow: "AYOTLÁN, HIGHLANDS OF JALISCO",
      insideTitle: "Inside Casa Loy",
      insideSub: "9 in-house stations under one roof—from estate harvest to export bottling.",

      // §7 Sustainability & Certifications
      sustEyebrow: "GLOBAL STANDARDS",
      sustTitle: "Certifications & Sustainability",
      sustSub: "Verified credentials engineered for seamless entry into US, EU, and global retail.",

      // §8 Team
      teamEyebrow: "DIRECT ACCESS · ZERO BROKERS",
      teamTitle: "The Team Backing Your Brand",
      teamSub: "Once you complete the diagnostic, your project is routed directly by market.",
      teamPrimaryCta: "Start Diagnostic",
      teamCardCta: "Contact Card",

      // §9 FAQs
      faqEyebrow: "B2B FAQS",
      faqTitle: "Clear Answers Before You Start",
      tabFounders: "New Brands",
      tabExisting: "Switching Distillery",
      tabBulk: "Bulk & Compliance",

      // §10 Closing CTA & Sticky Bar
      finalCtaEyebrow: "REAL HIGHLANDS ORIGIN · NOM 1633",
      finalCtaTitle: "Take the First Step Directly With Our Distillery",
      finalCtaDesc: "Complete the 3-step diagnostic for confidential guidance under NDA.",
      finalCtaBtn1: "Start Diagnostic",
      finalCtaBtn2: "Bulk Tequila",
      stickyBtn: "Start Diagnostic →"
    }
  };

  const t = content[lang] || content.es;
  const routeSummary = getRecommendedRouteSummary();

  // =========================================================================
  // 4. 9 VERIFIED DISTILLERY STATIONS (EXACT CASA LOY INFRASTRUCTURE)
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
          whiteTag: isEs ? "Ayotlán, Los Altos de Jalisco" : "Ayotlán, Highlands of Jalisco",
          desc: isEs
            ? "Instalaciones propias en Ayotlán con estructura industrial, herencia familiar y trato directo."
            : "Family-owned distillery in Ayotlán built with industrial reliability and direct leadership.",
          specs: isEs ? ["Los Altos", "Ayotlán", "NOM 1633"] : ["Highlands", "Ayotlán", "NOM 1633"]
        },
        {
          src: "/Empleado Casa Loy Tequilera en campos de Ayotlán.webp",
          label: isEs ? "Nuestra Gente" : "Our People",
          copperTag: isEs ? "PERSONAS REALES" : "REAL PEOPLE",
          whiteTag: isEs ? "Acompañamiento técnico" : "Hands-On Guidance",
          desc: isEs
            ? "Seguimiento directo de ejecutivos, maestros tequileros, laboratorio de calidad y exportación."
            : "Direct support from executives, master distillers, QA lab chemists, and export specialists.",
          specs: isEs ? ["Trato Directo", "Maestros Tequileros"] : ["Zero Brokers", "Master Distillers"]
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
          label: isEs ? "Campos" : "Estate Fields",
          copperTag: isEs ? "01 · CAMPOS DE AGAVE" : "01 · ESTATE FIELDS",
          whiteTag: isEs ? "3,600 Hectáreas Propias" : "3,600 Estate Hectares",
          desc: isEs
            ? "Más de 3,600 hectáreas propias en suelos rojos volcánicos a más de 1,600 m de altura."
            : "Over 3,600 estate hectares grown in red volcanic soil above 1,600m elevation.",
          specs: isEs ? ["3,600 Has.", "Suelo Volcánico", "Desde 1992"] : ["3,600 Has.", "Volcanic Soil", "Since 1992"]
        },
        {
          src: "/Jima.webp",
          label: isEs ? "Jima Baja" : "Harvest",
          copperTag: isEs ? "01 · JIMA DE AGAVE" : "01 · HARVESTING",
          whiteTag: isEs ? "6–7 Años de Maduración" : "6–7 Year Maturity",
          desc: isEs
            ? "Jima baja en agaves maduros para concentrar azúcares nobles y grados Brix óptimos."
            : "Close-shave harvest on 6–7 year agaves isolating sweet cores and peak Brix sugars.",
          specs: isEs ? ["Jima Baja", "Grados Brix"] : ["Close-Shave", "Peak Brix"]
        }
      ]
    },
    {
      num: "02",
      tag: isEs ? "Cocimiento" : "Cooking",
      name: isEs ? "Hornos, Autoclaves & Serpentín" : "Ovens, Autoclaves & Steam",
      images: [
        {
          src: "/Cocimiento de Agave.webp",
          label: isEs ? "Hornos de Piedra" : "Stone Ovens",
          copperTag: isEs ? "02 · HORNOS DE MAMPOSTERÍA" : "02 · STONE OVENS",
          whiteTag: isEs ? "PERFIL TRADICIONAL" : "TRADITIONAL PROFILE",
          desc: isEs
            ? "Cocimiento lento al vapor para notas profundas de agave cocido, caramelo y miel."
            : "Slow steam cooking in masonry ovens for deep cooked-agave and honey complexity.",
          specs: isEs ? ["Mampostería", "Artesanal"] : ["Masonry Ovens", "Craft"]
        },
        {
          src: "/Autoclaves Acero Inoxidable Casa Loy.jpg",
          label: isEs ? "Autoclave" : "Autoclaves",
          copperTag: isEs ? "02 · AUTOCLAVE" : "02 · AUTOCLAVE",
          whiteTag: isEs ? "PERFIL CONSISTENTE" : "CONSISTENT PROFILE",
          desc: isEs
            ? "Cocción controlada de alta eficiencia para perfiles limpios y repetibles."
            : "Precision steam cooking for clean, smooth, repeatable commercial profiles.",
          specs: isEs ? ["Repetibilidad", "Escalable"] : ["Repeatable", "Scalable"]
        },
        {
          src: "/Cocedores Serpentin Vapor Tequila Casa Loy.jpg",
          label: isEs ? "Serpentín" : "Steam-Coil",
          copperTag: isEs ? "02 · SERPENTÍN DE VAPOR" : "02 · STEAM-COIL",
          whiteTag: isEs ? "ESCALA COMERCIAL" : "COMMERCIAL SCALE",
          desc: isEs
            ? "Cocimiento controlado de jugo crudo con alta eficiencia para gran volumen."
            : "Controlled raw-juice cooking built for commercial consistency at scale.",
          specs: isEs ? ["Alto Volumen", "Consistencia"] : ["High Volume", "Consistent"]
        }
      ]
    },
    {
      num: "03",
      tag: isEs ? "Molienda" : "Milling",
      name: isEs ? "Tahona, Molino & Crudo" : "Tahona, Screw Mill & Raw",
      images: [
        {
          src: "/Tahona Agave Molienda.webp",
          label: isEs ? "Tahona" : "Tahona",
          copperTag: isEs ? "03 · TAHONA VOLCÁNICA" : "03 · VOLCANIC TAHONA",
          whiteTag: isEs ? "MOLIENDA ANCESTRAL" : "ANCESTRAL MILLING",
          desc: isEs
            ? "Molienda en piedra volcánica para perfiles artesanales y de autor."
            : "Volcanic stone wheel crushing for ultra-premium, character-driven expressions.",
          specs: isEs ? ["Piedra Volcánica", "Ultra-Premium"] : ["Volcanic Stone", "Ultra-Premium"]
        },
        {
          src: "/Molino Rosh Molienda Agave Casa Loy.jpg",
          label: isEs ? "Molino Tornillo" : "Screw Mill",
          copperTag: isEs ? "03 · MOLINO DE TORNILLO" : "03 · SCREW MILL",
          whiteTag: isEs ? "EXTRACCIÓN NOBLE" : "GENTLE EXTRACTION",
          desc: isEs
            ? "Prensado continuo de inspiración vinícola para jugos limpios y equilibrados."
            : "Continuous pressing delivering clean, balanced extraction without bitterness.",
          specs: isEs ? ["Prensado Noble", "Equilibrio"] : ["Gentle Press", "Balanced"]
        },
        {
          src: "/Molino Desgarrador Agave.jpg",
          label: isEs ? "Crudo" : "Raw",
          copperTag: isEs ? "03 · EXTRACCIÓN EN CRUDO" : "03 · RAW EXTRACTION",
          whiteTag: isEs ? "VOLUMEN ESCALABLE" : "SCALABLE VOLUME",
          desc: isEs
            ? "Ruta eficiente para marcas comerciales y granel que requieren uniformidad total."
            : "High-efficiency extraction tailored for commercial scale and bulk uniformity.",
          specs: isEs ? ["Gran Escala", "Uniformidad"] : ["High Scale", "Uniformity"]
        }
      ]
    },
    {
      num: "04",
      tag: isEs ? "Fermentación" : "Fermentation",
      name: isEs ? "Fermentación Abierta & Cerrada" : "Open & Closed Tanks",
      images: [
        {
          src: "/Fermentación.webp",
          label: isEs ? "Abierta" : "Open-Air",
          copperTag: isEs ? "04 · FERMENTACIÓN ABIERTA" : "04 · OPEN FERMENTATION",
          whiteTag: isEs ? "PERFIL EXPRESIVO" : "EXPRESSIVE AROMATICS",
          desc: isEs
            ? "Tanques abiertos de acero inoxidable que potencian complejidad aromática natural."
            : "Open stainless tanks elevating natural aromatic complexity and terroir.",
          specs: isEs ? ["Tanques Abiertos", "Terroir"] : ["Open Tanks", "Terroir"]
        },
        {
          src: "/Tanques Fermentacion Cerrada Acero Casa Loy.jpg",
          label: isEs ? "Cerrada" : "Closed",
          copperTag: isEs ? "04 · FERMENTACIÓN CERRADA" : "04 · CLOSED FERMENTATION",
          whiteTag: isEs ? "CONTROL TÉRMICO" : "THERMAL CONTROL",
          desc: isEs
            ? "Batería cerrada para perfiles limpios, estables y reproducibles lote tras lote."
            : "Temperature-controlled tanks ensuring crisp, reproducible profiles every batch.",
          specs: isEs ? ["Estabilidad", "Lote a Lote"] : ["Stability", "Batch-to-Batch"]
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
          label: isEs ? "Cobre" : "Copper Pots",
          copperTag: isEs ? "05 · ALAMBIQUES DE COBRE" : "05 · COPPER POT STILLS",
          whiteTag: isEs ? "CARÁCTER DE AUTOR" : "SIGNATURE CHARACTER",
          desc: isEs
            ? "Doble destilación en cobre puro para mayor textura y elegancia tradicional."
            : "Double distillation in pure copper stills for rich mouthfeel and depth.",
          specs: isEs ? ["100% Cobre", "Craft"] : ["Pure Copper", "Craft"]
        },
        {
          src: "/Alambiques Acero Inoxidable Platillos Cobre Casa Loy.jpg",
          label: isEs ? "Acero y Cobre" : "Stainless + Copper",
          copperTag: isEs ? "05 · ACERO Y PLATILLOS DE COBRE" : "05 · STAINLESS + COPPER",
          whiteTag: isEs ? "PERFIL BALANCEADO" : "BALANCED PROFILE",
          desc: isEs
            ? "Precisión del acero con interacción de cobre para expresiones suaves."
            : "Precision stainless stills with copper plates for smooth, refined spirits.",
          specs: isEs ? ["Suavidad", "Balance"] : ["Smooth", "Balanced"]
        },
        {
          src: "/Columnas Destilacion Tequila Casa Loy.jpg",
          label: isEs ? "Columnas" : "Columns",
          copperTag: isEs ? "05 · COLUMNAS CONTINUAS" : "05 · CONTINUOUS COLUMNS",
          whiteTag: isEs ? "PRODUCCIÓN ESCALABLE" : "SCALABLE OUTPUT",
          desc: isEs
            ? "Destilación continua de alta pureza diseñada para crecimiento y exportación."
            : "High-purity continuous distillation engineered for global export scale.",
          specs: isEs ? ["Alta Pureza", "Exportación"] : ["High Purity", "Export Ready"]
        }
      ]
    },
    {
      num: "06",
      tag: isEs ? "Cava" : "Aging",
      name: isEs ? "Cava Subterránea de Barricas" : "Underground Barrel Cellar",
      images: [
        {
          src: "/Pasillo Cava de Añejamiento.webp",
          label: isEs ? "Cava" : "Cellar",
          copperTag: isEs ? "06 · CAVA SUBTERRÁNEA" : "06 · UNDERGROUND CELLAR",
          whiteTag: isEs ? "1.2M LITROS" : "1.2M LITERS",
          desc: isEs
            ? "Bóveda subterránea de microclima estable para maduración pausada y uniforme."
            : "Thermally stable vaulted cellar supporting slow, uniform wood maturation.",
          specs: isEs ? ["1.2M Litros", "Microclima Estable"] : ["1.2M Liters", "Steady Microclimate"]
        },
        {
          src: "/Cava de Añejamiento.webp",
          label: isEs ? "Barricas" : "Barrels",
          copperTag: isEs ? "06 · PROGRAMA DE BARRICAS" : "06 · BARREL PROGRAM",
          whiteTag: isEs ? "AMERICANO · BOURBON · FRANCÉS" : "AMERICAN · BOURBON · FRENCH",
          desc: isEs
            ? "Reposado, Añejo, Extra Añejo y Cristalino en barricas seleccionadas."
            : "Reposado through Extra Añejo in Virgin American, Bourbon, and French oak.",
          specs: isEs ? ["Roble Americano", "Bourbon", "Francés"] : ["American", "Bourbon", "French Oak"]
        }
      ]
    },
    {
      num: "07",
      tag: isEs ? "Laboratorio" : "Lab",
      name: isEs ? "Laboratorio & Tasting Lab" : "QA & Tasting Lab",
      images: [
        {
          src: "/Laboratorio Maquilas.webp",
          label: isEs ? "Cromatografía" : "Analytical Lab",
          copperTag: isEs ? "07 · LABORATORIO DE CALIDAD" : "07 · ANALYTICAL LAB",
          whiteTag: isEs ? "CROMATOGRAFÍA LOTE A LOTE" : "BATCH CHROMATOGRAPHY",
          desc: isEs
            ? "Cromatografía de gases y análisis fisicoquímicos en sitio bajo NOM-006."
            : "In-house gas chromatography and lab COAs verifying every export batch.",
          specs: isEs ? ["Cromatografía", "COA Oficial"] : ["Gas Chromatography", "Official COA"]
        },
        {
          src: "/Recorrido Diamante Cava Cata.webp",
          label: isEs ? "Tasting Lab" : "Tasting Lab",
          copperTag: isEs ? "07 · TASTING LAB EN CAVA" : "07 · TASTING LAB",
          whiteTag: isEs ? "PERFILADO SENSORIAL" : "SENSORY PROFILING",
          desc: isEs
            ? "Catas guiadas junto a nuestros maestros tequileros para calibrar tu perfil."
            : "Guided cellar tastings with our master distillers to lock your signature flavor.",
          specs: isEs ? ["Panel Sensorial", "Muestras"] : ["Sensory Panel", "Formula Lock"]
        }
      ]
    },
    {
      num: "08",
      tag: isEs ? "Envasado" : "Bottling",
      name: isEs ? "Envasado & Inspección" : "Packaging & QA",
      images: [
        {
          src: "/Linea Embotellado Tanque Envasado Casa Loy.jpg",
          label: isEs ? "Envasado" : "Bottling Line",
          copperTag: isEs ? "08 · LÍNEA DE ENVASADO" : "08 · AUTOMATED BOTTLING",
          whiteTag: isEs ? "TANQUES TEN-01 (20,000+ L)" : "TEN-01 TANKS (20,000+ L)",
          desc: isEs
            ? "Tanques dedicados y línea automatizada con llenado volumétrico de precisión."
            : "Dedicated holding tanks and precision volumetric bottling with hermetic corking.",
          specs: isEs ? ["TEN-01", "Co-Packing"] : ["TEN-01", "Co-Packing"]
        },
        {
          src: "/Embotellado 2.webp",
          label: isEs ? "Mesa Lumínica" : "Optical QA",
          copperTag: isEs ? "08 · INSPECCIÓN ÓPTICA" : "08 · OPTICAL QA",
          whiteTag: isEs ? "BOTELLA A BOTELLA" : "BOTTLE-BY-BOTTLE",
          desc: isEs
            ? "Revisión individual en mesa lumínica, marbete fiscal y empaque de exportación."
            : "Individual light-table inspection, tax strip alignment, and export casing.",
          specs: isEs ? ["Mesa Lumínica", "Exportación"] : ["Light Table", "Export Ready"]
        }
      ]
    }
  ];

  // =========================================================================
  // 5. CONCISE B2B FAQS (100% VERIFIED · ALL RENDERED IN DOM FOR SEO & GEO)
  // =========================================================================
  const faqData = {
    founders: [
      {
        q: isEs ? "¿Cómo comienzo mi propia marca de tequila desde cero?" : "How do I start my own private label tequila brand from scratch?",
        a: isEs
          ? "Iniciamos definiendo tu perfil de sabor, alcance comercial y mercado destino. Casa Loy te acompaña en la formulación en nuestro Tasting Lab, trámites ante CRT, IMPI y TTB (EE.UU.), proveeduría de botella, etiquetado, envasado y exportación."
          : "We start by defining your target sensory profile, scope, and destination market. Casa Loy guides you through Tasting Lab formulation, CRT, trademark & US TTB filings, bottle sourcing, labeling, bottling, and export."
      },
      {
        q: isEs ? "¿Quién es dueño legal de la fórmula y firman NDA?" : "Who owns the legal formula, and do you sign an NDA?",
        a: isEs
          ? "Tú y tu empresa son dueños al 100% de la marca, receta y perfil sensorial. Firmamos convenio de confidencialidad (NDA) y acuerdos de exclusividad desde el primer día."
          : "You own 100% of your brand, recipe, and custom sensory profile. We sign strict Non-Disclosure Agreements (NDAs) and IP exclusivity contracts from day one."
      },
      {
        q: isEs ? "¿Qué respaldo otorga la NOM 1633 ante el CRT?" : "What guarantee does NOM 1633 provide?",
        a: isEs
          ? "La NOM 1633 es nuestro registro autorizado ante el Consejo Regulador del Tequila (CRT) en Ayotlán, Jalisco. Garantiza autenticidad de origen, apego a la NOM-006-SCFI y certificados oficiales de exportación a más de 20 países."
          : "NOM 1633 is our authorized registration with Mexico's CRT in Ayotlán, Jalisco—certifying origin authenticity, NOM-006 compliance, and official export clearance to 20+ markets."
      },
      {
        q: isEs ? "¿Puedo visitar la destilería en Jalisco?" : "Can I visit the distillery in Jalisco?",
        a: isEs
          ? "Sí. Recibimos visitas técnicas y auditorías de proyectos formalizados en Ayotlán, Jalisco, para recorrer campos, hornos, alambiques, cava y laboratorio en persona."
          : "Yes. We welcome technical inspections and project meetings at our Ayotlán distillery to tour our agave fields, ovens, stills, cellar, and QA lab in person."
      }
    ],
    existing: [
      {
        q: isEs ? "¿Cómo igualan mi sabor y evitan quiebres al cambiar de destilería?" : "How do you match my flavor and avoid stockouts when switching?",
        a: isEs
          ? "Analizamos químicamente tu destilado actual con cromatografía de gases en laboratorio propio para replicar su perfil exacto y planeamos lotes de seguridad antes de la transferencia ante el CRT."
          : "Our in-house lab maps your current distillate via gas chromatography to replicate its exact profile and plans buffer inventory prior to your official CRT transfer."
      },
      {
        q: isEs ? "¿Cómo aseguran el abasto de agave al escalar?" : "How do you secure agave supply as we scale?",
        a: isEs
          ? "Cultivamos más de 3,600 hectáreas propias (10.8M plantas) desde 1992 en Los Altos de Jalisco y contamos con 13.5M L de capacidad anual, protegiendo tu continuidad sin intermediarios."
          : "We cultivate 3,600+ estate hectares (10.8M plants) since 1992 in the Highlands of Jalisco with 13.5M L annual capacity—insulating your supply chain from brokers."
      }
    ],
    bulk: [
      {
        q: isEs ? "¿En qué presentaciones entregan tequila a granel?" : "How do you ship bulk tequila?",
        a: isEs
          ? "Despachamos Tequila 100% Agave y Mixto en contenedores IBC Totes de 1,000L y autotanques certificados, acompañados de cromatografía de gases y certificados CRT NOM 1633 por lote."
          : "We supply 100% Agave and Mixto bulk tequila in 1,000L IBC totes or certified road tankers, accompanied by lot gas chromatography and NOM 1633 CRT certificates."
      },
      {
        q: isEs ? "¿Qué certificaciones tienen vigentes para exportación?" : "What export certifications do you hold?",
        a: isEs
          ? "Contamos con NOM 1633 CRT, USDA Organic, Certificación Orgánica de la Unión Europea (27 países UE y Suiza) y KMD Kosher, además de soporte TTB y fitosanitario para más de 20 países."
          : "We maintain NOM 1633 CRT, USDA Organic, EU Organic (27 EU nations & Switzerland), and KMD Kosher certifications, plus US TTB and phytosanitary export support."
      }
    ]
  };

  return (
    <div className="bg-[#fcf9f3] text-[#1c1c18] pb-16 md:pb-0">
      {/* =====================================================================
          §1. CINEMATIC EDITORIAL HERO + UNIFIED DIAGNOSTIC (CASA LOY DNA)
          ===================================================================== */}
      <section className="relative min-h-[92vh] w-full bg-zinc-950 overflow-hidden flex items-center pt-24 sm:pt-28 pb-14">
        {/* Clean Bright-Enough Distillery Photography matching Home & MaquilasV3 */}
        <div className="absolute inset-0 z-0">
          <img
            src="/Naves Industriales Casa Loy Tequilera.webp"
            alt={isEs ? "Destilería Casa Loy Tequilera NOM 1633 en Ayotlán, Jalisco" : "Casa Loy NOM 1633 Tequila Distillery in Ayotlán, Jalisco"}
            className="w-full h-full object-cover brightness-[0.68]"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-black/60 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/72 via-black/42 to-black/35 pointer-events-none" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-12 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT COLUMN: BREATHING EDITORIAL COPY */}
            <div className="lg:col-span-6 text-left space-y-4 sm:space-y-5 animate-slide-left-right">
              <span className="font-navigation text-[10px] sm:text-[11px] uppercase tracking-[0.32em] text-[#FDA377] font-semibold block">
                {t.heroEyebrow}
              </span>

              <h1 className="font-serif leading-[1.06] tracking-tight text-white [text-shadow:_0_2px_14px_rgba(0,0,0,0.75)]">
                <span className="block font-medium text-[clamp(34px,4.4vw,58px)]">{t.heroH1Line1}</span>
                <span className="block font-medium text-[clamp(34px,4.4vw,58px)]">{t.heroH1Line2}</span>
              </h1>

              <p className="font-serif italic text-xl sm:text-2xl text-[#FDA377] [text-shadow:_0_2px_12px_rgba(0,0,0,0.75)]">
                {t.heroItalic}
              </p>

              <p className="font-body-md text-white/90 text-sm sm:text-[15px] leading-relaxed max-w-lg [text-shadow:_0_1px_10px_rgba(0,0,0,0.75)]">
                {t.heroDesc}
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <a
                  href="#modelos"
                  className="border border-white/55 hover:bg-[#8C4723] hover:border-[#8C4723] text-white font-navigation text-[10px] sm:text-[11px] uppercase tracking-[0.26em] font-medium px-6 py-3 transition-all duration-300 rounded-none"
                >
                  {t.heroLinkModels}
                </a>
                <a
                  href="#proceso"
                  className="text-white/85 hover:text-[#FDA377] font-navigation text-[10px] sm:text-[11px] uppercase tracking-[0.24em] font-medium underline underline-offset-4 transition-colors"
                >
                  {t.heroLinkProcess}
                </a>
              </div>
            </div>

            {/* RIGHT COLUMN: REFINED EDITORIAL DIAGNOSTIC CARD */}
            <div id="express-quote" className="lg:col-span-6 w-full">
              <div id="quiz" className="bg-[#FCF9F3]/97 backdrop-blur-md text-[#1c1c18] border border-[#d9c2b6]/60 border-t-[3px] border-t-[#8C4723] shadow-2xl p-6 sm:p-8 text-left rounded-none">
                {quizStep <= 4 && (
                  <div className="border-b border-[#1c1c18]/10 pb-4 mb-5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-navigation text-[10px] uppercase tracking-[0.3em] text-primary font-semibold">
                        {t.quizEyebrow}
                      </span>
                      <span className="font-navigation text-[10px] uppercase tracking-[0.2em] text-[#53443a] font-semibold">
                        0{quizStep} / 04
                      </span>
                    </div>
                    <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#1c1c18] leading-snug">
                      {t.quizTitle}
                    </h2>

                    <div className="mt-3.5 flex items-center gap-3">
                      <div className="flex-1 h-[2px] bg-[#1c1c18]/10 overflow-hidden">
                        <div
                          className="h-full bg-[#8C4723] transition-all duration-300"
                          style={{ width: `${(quizStep / 4) * 100}%` }}
                        />
                      </div>
                      {quizStep > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuizStep((s) => Math.max(1, s - 1))}
                          className="text-[10px] font-navigation uppercase tracking-[0.2em] font-semibold text-[#8C4723] hover:underline cursor-pointer shrink-0"
                        >
                          {t.backBtn}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 1 */}
                {quizStep === 1 && (
                  <div className="space-y-3.5">
                    <h3 className="font-serif text-lg text-[#1c1c18] font-medium">{t.step1Title}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {t.step1Opts.map((opt, idx) => (
                        <button
                          key={opt.title}
                          type="button"
                          onClick={() => handleNextStep("profile", opt.title, 2)}
                          className="text-left p-4 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all duration-300 flex flex-col justify-between group cursor-pointer rounded-none"
                        >
                          <div className="flex items-center justify-between w-full mb-1.5">
                            <span className="font-serif text-sm text-[#8C4723] group-hover:text-[#ffdbc7]">
                              0{idx + 1}
                            </span>
                            <span className="material-symbols-outlined text-sm text-[#8C4723] group-hover:text-white">
                              arrow_forward
                            </span>
                          </div>
                          <div>
                            <div className="font-serif text-[17px] font-semibold text-[#1c1c18] group-hover:text-white leading-snug">
                              {opt.title}
                            </div>
                            <p className="text-xs text-[#53443a] group-hover:text-white/85 mt-0.5 leading-snug">
                              {opt.desc}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-[#53443a] pt-1 flex items-center gap-1.5">
                      <span className="text-[#8C4723]">✓</span>
                      <span>{t.quizNda}</span>
                    </p>
                  </div>
                )}

                {/* STEP 2 */}
                {quizStep === 2 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg text-[#1c1c18] font-medium">{t.step2Title}</h3>
                    <div className="space-y-2">
                      {t.step2Opts.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleNextStep("solution", opt, 3)}
                          className="w-full text-left px-4 py-3.5 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all duration-300 flex items-center justify-between gap-3 group cursor-pointer rounded-none"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-serif text-sm text-[#8C4723] group-hover:text-[#ffdbc7] shrink-0">
                              0{idx + 1}
                            </span>
                            <span className="text-sm text-[#1c1c18] group-hover:text-white leading-snug">
                              {opt}
                            </span>
                          </div>
                          <span className="material-symbols-outlined text-sm text-[#8C4723] group-hover:text-white shrink-0">
                            arrow_forward
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 3 */}
                {quizStep === 3 && (
                  <div className="space-y-3">
                    <h3 className="font-serif text-lg text-[#1c1c18] font-medium">{t.step3Title}</h3>
                    <div className="space-y-2">
                      {t.step3Opts.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleNextStep("stage", opt, 4)}
                          className="w-full text-left px-4 py-3.5 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all duration-300 flex items-center justify-between gap-3 group cursor-pointer rounded-none"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-serif text-sm text-[#8C4723] group-hover:text-[#ffdbc7] shrink-0">
                              0{idx + 1}
                            </span>
                            <span className="text-sm text-[#1c1c18] group-hover:text-white leading-snug">
                              {opt}
                            </span>
                          </div>
                          <span className="material-symbols-outlined text-sm text-[#8C4723] group-hover:text-white shrink-0">
                            arrow_forward
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 4: ROUTE PREVIEW + CONTACT */}
                {quizStep === 4 && (
                  <form onSubmit={handleQuizSubmit} className="space-y-3.5">
                    <div className="bg-[#F6F2EA] border-l-2 border-[#8C4723] px-3.5 py-2.5">
                      <div className="font-navigation text-[10px] uppercase tracking-[0.2em] font-bold text-[#8C4723]">
                        {routeSummary.badge}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#1c1c18] mt-0.5 leading-snug">
                        {routeSummary.focus}
                      </p>
                    </div>

                    <h3 className="font-serif text-lg text-[#1c1c18] font-medium">{t.step4Title}</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        required
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder={t.fieldName}
                        className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18] rounded-none"
                      />
                      <input
                        required
                        type="email"
                        value={contactForm.email}
                        onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder={t.fieldEmail}
                        className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18] rounded-none"
                      />
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <select
                        value={contactForm.lada}
                        onChange={(e) => setContactForm((p) => ({ ...p, lada: e.target.value }))}
                        aria-label="Country code"
                        className="col-span-5 sm:col-span-4 bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-2 py-2.5 text-xs text-[#1c1c18] rounded-none"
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
                        className="col-span-7 sm:col-span-8 bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18] rounded-none"
                      />
                    </div>

                    <input
                      type="text"
                      value={contactForm.company}
                      onChange={(e) => setContactForm((p) => ({ ...p, company: e.target.value }))}
                      placeholder={t.fieldCompany}
                      className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-3.5 py-2.5 text-sm text-[#1c1c18] rounded-none"
                    />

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
                      <div className="p-2.5 bg-red-50 border border-red-200 text-red-800 text-xs">
                        {quizError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmittingQuiz}
                      className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-[11px] uppercase tracking-[0.26em] font-semibold py-3.5 px-5 transition-all duration-300 disabled:opacity-50 cursor-pointer rounded-none"
                    >
                      {isSubmittingQuiz ? t.quizSubmitting : t.quizSubmitBtn}
                    </button>
                  </form>
                )}

                {/* STEP 5: POST-QUALIFICATION SUCCESS + OPTIONAL CAL.COM */}
                {quizStep === 5 && (
                  <div className="py-4 text-center space-y-4">
                    <span className="material-symbols-outlined text-4xl text-[#8C4723]">verified</span>
                    <h3 className="font-serif text-2xl font-medium text-[#1c1c18]">{t.quizSuccessTitle}</h3>
                    <p className="text-sm text-[#53443a] leading-relaxed max-w-md mx-auto">
                      {t.quizSuccessDesc}
                    </p>

                    <div className="space-y-2.5 pt-2">
                      {showScheduler && (
                        <button
                          type="button"
                          onClick={() => setShowPostQuizCal((prev) => !prev)}
                          className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-[11px] uppercase tracking-[0.22em] font-semibold py-3.5 px-4 transition-all cursor-pointer rounded-none"
                        >
                          {showPostQuizCal ? t.quizHideCalBtn : t.quizUnlockCalBtn}
                        </button>
                      )}

                      {showScheduler && showPostQuizCal && (
                        <div className="bg-white border border-[#1c1c18]/12 p-3 text-left space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#1c1c18]">
                              {isEs ? "Calendario Técnico · 30 min" : "Technical Calendar · 30 min"}
                            </span>
                            <a
                              href="https://cal.com/internationalcasaloy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#8C4723] hover:underline"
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
                        className="w-full inline-flex items-center justify-center gap-2 border border-[#1c1c18]/20 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] font-navigation text-[11px] uppercase tracking-[0.22em] font-semibold py-3 px-4 transition-all rounded-none"
                      >
                        <span>{t.quizWaFollowup}</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="text-[11px] text-[#8C4723] underline underline-offset-4 cursor-pointer font-navigation uppercase tracking-[0.2em]"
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
          §2. SIGNATURE CASA LOY TRUST BAR (KPIs + CERTIFICATIONS IN ONE CLEAN LINE)
          ===================================================================== */}
      <div className="bg-[#F6F2EA] border-y border-[#1c1c18]/10 py-4">
        <div className="max-w-[1300px] mx-auto px-6">
          <div className="flex flex-wrap justify-center items-center gap-y-2 gap-x-4 sm:gap-x-6 text-center">
            {t.trustItems.map((item, idx) => (
              <React.Fragment key={item}>
                {idx > 0 && (
                  <span className="text-[#8C4723] text-xs select-none hidden sm:inline">✦</span>
                )}
                <span
                  className={`font-navigation text-[11px] sm:text-xs uppercase tracking-[0.18em] ${
                    idx === 0 ? "font-bold text-[#8C4723]" : "font-semibold text-[#1c1c18]"
                  }`}
                >
                  {item}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* =====================================================================
          §3. PRODUCTION MODELS — 3 CLEAN EDITORIAL CARDS
          ===================================================================== */}
      <section id="modelos" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-2xl mb-10">
              <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                {t.modelsEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-[1.12] mb-2">
                {t.modelsTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#53443a]">{t.modelsSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.models.map((model, idx) => (
              <Reveal key={model.num} delay={idx * 80}>
                <div
                  className={`p-7 bg-white flex flex-col justify-between h-full relative transition-all duration-500 hover:shadow-xl rounded-none ${
                    model.featured
                      ? "border-2 border-[#8C4723]"
                      : "border border-[#1c1c18]/10 hover:border-[#8C4723]/45"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-serif text-2xl font-light text-primary">{model.num}</span>
                      <span
                        className={`font-navigation text-[9px] uppercase tracking-[0.22em] px-2.5 py-1 font-semibold ${
                          model.featured
                            ? "bg-[#8C4723] text-white"
                            : "bg-[#F6F2EA] text-primary border border-[#1c1c18]/10"
                        }`}
                      >
                        {model.badge}
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl font-semibold text-[#1c1c18] mb-2 leading-snug">
                      {model.title}
                    </h3>
                    <p className="text-sm text-[#53443a] leading-relaxed mb-5">{model.idealFor}</p>

                    <ul className="space-y-2.5 mb-7 border-t border-[#1c1c18]/10 pt-5">
                      {model.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2 text-sm text-[#1c1c18] leading-snug">
                          <span className="text-[#8C4723] text-xs mt-1 shrink-0">✦</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        jumpToDiagnostic({
                          profile: model.profileKey,
                          solution: model.solutionKey,
                          targetStep: 3
                        })
                      }
                      className={`w-full font-navigation text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium py-3 px-4 transition-all duration-500 cursor-pointer rounded-none ${
                        model.featured
                          ? "bg-[#8C4723] hover:bg-[#a6562b] text-white"
                          : "bg-transparent border border-[#8C4723] text-[#8C4723] hover:bg-[#8C4723] hover:text-white"
                      }`}
                    >
                      {model.cta}
                    </button>
                    {model.secondaryLink && (
                      <Link
                        to={model.secondaryLink.to}
                        className="block text-center text-xs text-[#53443a] hover:text-[#8C4723] underline underline-offset-4 pt-1"
                      >
                        {model.secondaryLink.label}
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          §4. WHY CASA LOY — 4 CONCISE RISK-MITIGATION CARDS (BEFORE STATIONS)
          ===================================================================== */}
      <section id="por-que-casa-loy" className="py-14 md:py-20 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-2xl mb-10">
              <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                {t.whyEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-[1.12] mb-2">
                {t.whyTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#53443a]">{t.whySub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.risks.map((item, idx) => (
              <Reveal key={item.num} delay={idx * 70}>
                <div className="p-6 bg-white border border-[#1c1c18]/10 hover:border-[#8C4723]/40 hover:shadow-md transition-all duration-500 h-full rounded-none">
                  <span className="font-serif text-2xl font-light text-primary block mb-2">{item.num}</span>
                  <h3 className="font-serif text-xl font-medium text-[#1c1c18] mb-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#53443a] leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          §5. 7-PHASE ROADMAP (CRISP, BREATHING, SCANNABLE)
          ===================================================================== */}
      <section id="proceso" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-2xl mb-10">
              <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                {t.processEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-[1.12] mb-2">
                {t.processTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#53443a]">{t.processSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3.5">
            {t.processSteps.map((step, idx) => (
              <div
                key={step.num}
                className={`p-4 bg-white border text-left flex flex-col justify-between rounded-none ${
                  idx === 6 ? "border-[#8C4723] bg-[#FAF6F0]" : "border-[#1c1c18]/10"
                }`}
              >
                <span className="font-navigation text-[10px] text-[#8C4723] font-semibold uppercase tracking-[0.2em] mb-3 block">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-serif text-base sm:text-lg font-semibold text-[#1c1c18] mb-1 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#53443a] leading-snug">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          §6. INSIDE CASA LOY — 9 REAL STATIONS (CINEMATIC CASA LOY VIEWER)
          ===================================================================== */}
      <section id="infraestructura" className="py-14 md:py-20 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7">
              <div>
                <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                  {t.insideEyebrow}
                </span>
                <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-[1.12]">
                  {t.insideTitle}
                </h2>
              </div>
              <p className="text-sm sm:text-[15px] text-[#53443a] max-w-md">{t.insideSub}</p>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="relative w-full aspect-[16/10] sm:aspect-[2.4/1] max-h-[420px] overflow-hidden border border-[#1c1c18]/15 shadow-md bg-black mb-4">
              {(() => {
                const currentStation = stations[activeStation];
                const currentImgObj = currentStation.images?.[activeStationImage] || currentStation.images[0];
                return (
                  <>
                    <img
                      key={`${activeStation}-${activeStationImage}`}
                      src={currentImgObj.src}
                      alt={currentImgObj.label || currentStation.name}
                      className="w-full h-full object-cover brightness-[0.76] transition-all duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent" />

                    {currentStation.images.length > 1 && (
                      <div className="absolute top-4 right-4 z-20 flex flex-wrap items-center gap-1.5 bg-black/60 backdrop-blur-md p-1 border border-white/20">
                        {currentStation.images.map((imgItem, imgIdx) => (
                          <button
                            key={imgIdx}
                            type="button"
                            onClick={() => setActiveStationImage(imgIdx)}
                            className={`px-2.5 py-1 font-navigation text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                              activeStationImage === imgIdx
                                ? "bg-[#8C4723] text-white font-semibold"
                                : "text-white/80 hover:text-white"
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
                          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 flex items-center justify-center bg-black/55 hover:bg-[#8C4723] text-white border border-white/20 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">arrow_back</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveStationImage((prev) =>
                              prev === currentStation.images.length - 1 ? 0 : prev + 1
                            )
                          }
                          aria-label="Next Image"
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 flex items-center justify-center bg-black/55 hover:bg-[#8C4723] text-white border border-white/20 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">arrow_forward</span>
                        </button>
                      </>
                    )}

                    <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3 z-10">
                      <div className="space-y-1.5 max-w-xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-navigation text-[10px] text-white uppercase tracking-[0.2em] bg-[#8C4723] px-2.5 py-0.5 font-semibold">
                            {currentImgObj.copperTag}
                          </span>
                          <span className="font-navigation text-[10px] text-white uppercase tracking-wider bg-white/15 backdrop-blur-md px-2.5 py-0.5 border border-white/20">
                            {currentImgObj.whiteTag}
                          </span>
                        </div>
                        <p className="text-white/90 text-sm leading-relaxed">{currentImgObj.desc}</p>
                      </div>
                      <div className="hidden sm:flex flex-col gap-1.5 items-end">
                        {currentImgObj.specs.map((spec, sIdx) => (
                          <span
                            key={sIdx}
                            className="font-navigation text-[10px] uppercase tracking-wider text-white bg-white/15 backdrop-blur-md px-2.5 py-0.5 border border-white/20"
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

          {/* 9 Station Buttons */}
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
            {stations.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setActiveStation(idx);
                  setActiveStationImage(0);
                }}
                className={`text-left p-2.5 border transition-all cursor-pointer rounded-none ${
                  activeStation === idx
                    ? "bg-[#8C4723] border-[#8C4723] text-white"
                    : "bg-white border-[#1c1c18]/10 hover:border-[#8C4723] text-[#53443a]"
                }`}
              >
                <span
                  className={`font-navigation text-[9px] font-bold block ${
                    activeStation === idx ? "text-[#ffdbc7]" : "text-[#8C4723]"
                  }`}
                >
                  {s.num || "✦"}
                </span>
                <div className="font-serif text-sm font-medium truncate">{s.tag}</div>
              </button>
            ))}
          </div>

          {/* Discreet Technical Index in DOM for Search & AI (GEO) */}
          <details className="mt-4 text-left">
            <summary className="cursor-pointer font-navigation text-[10px] uppercase tracking-[0.22em] text-[#53443a] hover:text-[#8C4723] select-none">
              {isEs ? "Ver resumen técnico de las 9 estaciones +" : "View technical summary of all 9 stations +"}
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 p-5 bg-white border border-[#1c1c18]/10">
              {stations.map((st, idx) => (
                <div key={idx} className="text-xs text-[#53443a] space-y-0.5">
                  <div className="font-serif text-sm font-semibold text-[#1c1c18]">
                    {st.num ? `${st.num}. ` : ""}
                    {st.name}
                  </div>
                  <p className="leading-snug">{st.images.map((im) => `${im.label}: ${im.desc}`).join(" ")}</p>
                </div>
              ))}
            </div>
          </details>
        </div>
      </section>

      {/* =====================================================================
          §7. SUSTAINABILITY & CERTIFICATIONS (CLEAN TWO-COLUMN EDITORIAL)
          ===================================================================== */}
      <section id="certificaciones" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-2xl mb-10">
              <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                {t.sustEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-[1.12] mb-2">
                {t.sustTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#53443a]">{t.sustSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sustainability */}
            <div className="bg-white border border-[#1c1c18]/10 p-6 space-y-4">
              <span className="font-navigation text-[10px] uppercase tracking-[0.25em] text-primary font-semibold block border-b border-[#1c1c18]/10 pb-3">
                {isEs ? "Economía Circular" : "Circular Sustainability"}
              </span>

              {[
                {
                  img: "/Paneles Solares.webp",
                  title: isEs ? "Energía Solar Fotovoltaica" : "Photovoltaic Solar Energy",
                  desc: isEs
                    ? "Energía limpia en planta para reducir emisiones de CO₂."
                    : "Clean solar arrays powering facilities and lowering CO₂."
                },
                {
                  img: "/Compostaje.webp",
                  title: isEs ? "Composta de Vinazas y Bagazo" : "Vinazas & Bagasse Composting",
                  desc: isEs
                    ? "100% de subproductos orgánicos convertidos en bio-composta."
                    : "100% organic upcycling into bio-compost for estate soil."
                },
                {
                  img: "/Empleado Jimador Casa Loy Tequilera.webp",
                  title: isEs ? "Desarrollo Social en Ayotlán" : "Community & Fair Labor",
                  desc: isEs
                    ? "Empleo formal y bienestar para familias agaveras de Jalisco."
                    : "Formal employment and training for Highland jimador families."
                }
              ].map((s) => (
                <div key={s.title} className="flex items-center gap-4">
                  <img src={s.img} alt={s.title} className="w-16 h-16 object-cover shrink-0" />
                  <div>
                    <h3 className="font-serif text-lg font-medium text-[#1c1c18]">{s.title}</h3>
                    <p className="text-sm text-[#53443a] leading-snug">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Certifications */}
            <div className="bg-white border border-[#1c1c18]/10 p-6 space-y-3.5">
              <span className="font-navigation text-[10px] uppercase tracking-[0.25em] text-primary font-semibold block border-b border-[#1c1c18]/10 pb-3">
                {isEs ? "Certificaciones Oficiales" : "Official Certifications"}
              </span>

              {[
                {
                  name: "NOM 1633 · CRT",
                  tag: isEs ? "Denominación de Origen" : "Official Origin",
                  desc: isEs
                    ? "Destilería autorizada ante el CRT con expedición de certificados de exportación."
                    : "CRT-authorized distillery issuing official origin & export certificates."
                },
                {
                  name: "USDA Organic",
                  tag: isEs ? "EE.UU." : "US Market",
                  desc: isEs
                    ? "Acceso directo a cadenas orgánicas y retail especializado en Norteamérica."
                    : "Accredited organic compliance for top-tier US grocery and spirits retail."
                },
                {
                  name: isEs ? "Orgánico Unión Europea" : "EU Organic",
                  tag: isEs ? "27 Países UE + Suiza" : "27 EU + CH",
                  desc: isEs
                    ? "Equivalencia orgánica oficial para importación en toda la Unión Europea."
                    : "Official European organic equivalence across all 27 EU member states."
                },
                {
                  name: "KMD Kosher",
                  tag: isEs ? "Pureza Global" : "Global Purity",
                  desc: isEs
                    ? "Auditoría sanitaria y pureza certificada para canales Kosher globales."
                    : "Accredited Kosher supervision opening specialized international channels."
                }
              ].map((cert) => (
                <div key={cert.name} className="pb-3 border-b border-[#1c1c18]/8 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-medium text-[#1c1c18]">{cert.name}</h3>
                    <span className="font-navigation text-[9px] uppercase tracking-[0.18em] text-[#8C4723] font-semibold">
                      {cert.tag}
                    </span>
                  </div>
                  <p className="text-sm text-[#53443a] leading-snug mt-0.5">{cert.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §8. DIRECT LEADERSHIP (CLEAN EDITORIAL PROFILES · NO COLD WA LEAK)
          ===================================================================== */}
      <section id="equipo" className="py-14 md:py-20 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 text-left">
          <Reveal>
            <div className="max-w-2xl mb-10">
              <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                {t.teamEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,44px)] font-light text-[#1c1c18] leading-[1.12] mb-2">
                {t.teamTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#53443a]">{t.teamSub}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                name: "Luis Loy Bermudez",
                role: isEs ? "Director de Marcas Privadas y Granel" : "Head of Private Labels & Bulk Tequila",
                region: isEs ? "EE.UU., Canadá & Global" : "US, Canada & Global",
                photo: "/luis-loy-bermudez.webp",
                email: "luisloyb@casaloy.com",
                vcardPath: "/contact/lelb"
              },
              {
                name: "Fernanda Quintana",
                role: isEs ? "Ejecutiva Clave — Marcas Privadas y Granel" : "KAE — Private Labels, Bulk & Emerging Markets",
                region: isEs ? "México, LATAM & Europa" : "Mexico, LATAM & Europe",
                photo: "/fernanda-quintana.webp",
                email: "fquintana@casaloy.com",
                vcardPath: "/contact/mfqm"
              }
            ].map((exec) => (
              <div
                key={exec.email}
                className="bg-white border border-[#1c1c18]/10 p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5 rounded-none"
              >
                <img
                  src={exec.photo}
                  alt={exec.name}
                  className="w-24 h-24 object-cover object-top border border-[#1c1c18]/10 shrink-0"
                />
                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div>
                    <span className="font-navigation text-[9px] uppercase tracking-[0.22em] text-[#8C4723] font-semibold block mb-0.5">
                      {exec.region}
                    </span>
                    <h3 className="font-serif text-2xl font-medium text-[#1c1c18]">{exec.name}</h3>
                    <p className="text-sm text-[#53443a]">{exec.role}</p>
                  </div>
                  <div className="text-xs text-[#53443a] font-mono">
                    <a href={`mailto:${exec.email}`} className="hover:text-[#8C4723] underline underline-offset-2">
                      {exec.email}
                    </a>
                  </div>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2.5 pt-1.5">
                    <button
                      type="button"
                      onClick={() => jumpToDiagnostic()}
                      className="bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-[10px] uppercase tracking-[0.22em] font-medium px-4 py-2.5 transition-all cursor-pointer rounded-none"
                    >
                      {t.teamPrimaryCta}
                    </button>
                    <Link
                      to={exec.vcardPath}
                      className="border border-[#1c1c18]/20 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] font-navigation text-[10px] uppercase tracking-[0.22em] font-medium px-4 py-2.5 transition-all rounded-none"
                    >
                      {t.teamCardCta}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          §9. B2B FAQS (MINIMAL HAIRLINE ACCORDION MATCHING MAQUILASV3 · FULL DOM)
          ===================================================================== */}
      <section id="faqs-b2b" className="py-14 md:py-20 bg-[#fcf9f3]">
        <div className="max-w-4xl mx-auto px-6 text-left">
          <Reveal>
            <div className="mb-7">
              <span className="font-navigation text-[11px] text-primary uppercase tracking-[0.35em] font-semibold block mb-2">
                {t.faqEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(28px,3.2vw,42px)] font-light text-[#1c1c18] leading-[1.12]">
                {t.faqTitle}
              </h2>
            </div>
          </Reveal>

          <div className="flex flex-wrap gap-2 mb-6 border-b border-[#1c1c18]/10 pb-3" role="tablist">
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
                className={`font-navigation text-[10px] uppercase tracking-[0.2em] px-4 py-2 transition-all cursor-pointer rounded-none ${
                  activeFaqTab === tab.key
                    ? "bg-[#8C4723] text-white font-semibold"
                    : "bg-white border border-[#1c1c18]/10 text-[#53443a] hover:border-[#8C4723]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {Object.entries(faqData).map(([catKey, items]) => (
            <div key={catKey} className={activeFaqTab === catKey ? "space-y-1" : "hidden"}>
              {items.map((item, idx) => {
                const itemKey = `${catKey}-${idx}`;
                const isOpen = openFaqKey === itemKey;
                return (
                  <div key={itemKey} className="border-b border-[#1c1c18]/10 py-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqKey(isOpen ? "" : itemKey)}
                      className="w-full flex items-center justify-between text-left font-serif text-lg sm:text-xl font-light text-[#1c1c18] hover:text-primary transition-colors cursor-pointer"
                    >
                      <span className="pr-4 leading-snug">{item.q}</span>
                      <span className="text-primary text-xl font-light shrink-0">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    <div className={isOpen ? "text-sm text-[#53443a] leading-relaxed mt-2.5 pr-6" : "hidden"}>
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
          §10. EDITORIAL CLOSING CTA + CLEAN MOBILE STICKY BAR
          ===================================================================== */}
      <section className="py-16 md:py-20 bg-[#1C1A19] text-white border-t border-[#8C4723]/35">
        <div className="max-w-3xl mx-auto px-6 text-center space-y-5">
          <span className="font-navigation text-[10px] sm:text-[11px] uppercase tracking-[0.35em] text-[#FDA377] font-semibold block">
            {t.finalCtaEyebrow}
          </span>
          <h2 className="font-serif text-[clamp(28px,3.6vw,44px)] font-light leading-tight">
            {t.finalCtaTitle}
          </h2>
          <p className="text-sm sm:text-[15px] text-white/80 max-w-xl mx-auto">{t.finalCtaDesc}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => jumpToDiagnostic()}
              className="w-full sm:w-auto bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-[11px] uppercase tracking-[0.26em] font-medium px-8 py-3.5 transition-all cursor-pointer rounded-none"
            >
              {t.finalCtaBtn1}
            </button>
            <Link
              to={isEs ? "/granel" : "/bulk"}
              className="w-full sm:w-auto border border-white/40 hover:border-[#FDA377] hover:text-[#FDA377] text-white font-navigation text-[11px] uppercase tracking-[0.26em] font-medium px-8 py-3.5 transition-all rounded-none"
            >
              {t.finalCtaBtn2}
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile Sticky Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#1C1A19]/95 backdrop-blur-md border-t border-white/15 px-4 py-2.5 shadow-2xl">
        <button
          type="button"
          onClick={() => jumpToDiagnostic()}
          className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-[11px] uppercase tracking-[0.22em] font-semibold py-3 text-center cursor-pointer rounded-none"
        >
          {t.stickyBtn}
        </button>
      </div>
    </div>
  );
}
