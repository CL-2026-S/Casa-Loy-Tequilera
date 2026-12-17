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

// Reusable Cal.com script initializer
function mountCalInline(selector) {
  if (typeof window === "undefined") return;
  const container = document.querySelector(selector);
  if (container) {
    container.innerHTML = "";
  }

  (function (C, A, L) {
    let p = function (a, ar) {
      a.q.push(ar);
    };
    let d = C.document;
    C.Cal =
      C.Cal ||
      function () {
        let cal = C.Cal;
        let ar = arguments;
        if (!cal.loaded) {
          cal.ns = {};
          cal.q = cal.q || [];
          d.head.appendChild(d.createElement("script")).src = A;
          cal.loaded = true;
        }
        if (ar[0] === L) {
          const api = function () {
            p(api, arguments);
          };
          const namespace = ar[1];
          api.q = api.q || [];
          if (typeof namespace === "string") {
            cal.ns[namespace] = cal.ns[namespace] || api;
            p(cal.ns[namespace], ar);
            p(cal, ["initNamespace", namespace]);
          } else {
            p(cal, ar);
          }
          return;
        }
        p(cal, ar);
      };
  })(window, "https://app.cal.com/embed/embed.js", "init");

  if (window.Cal) {
    window.Cal("init", { origin: "https://cal.com" });
    window.Cal("inline", {
      elementOrSelector: selector,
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
  // 1. UNIFIED HERO DIAGNOSTIC (4 CONSISTENT STEPS + POST-QUALIFICATION CAL)
  // =========================================================================
  const [quizStep, setQuizStep] = useState(1);
  const [quizRenderTime] = useState(() => Date.now());
  const [quizAnswers, setQuizAnswers] = useState({
    profile: "",
    solution: "",
    market: ""
  });
  const [contactForm, setContactForm] = useState({
    name: "",
    company: "",
    lada: "",
    phone: "",
    email: "",
    volume: "",
    fax_website: ""
  });
  const effectiveLada = contactForm.lada || (isEs ? "52" : "1");
  const [quizTurnstile, setQuizTurnstile] = useState("");
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [showPostQuizCal, setShowPostQuizCal] = useState(false);

  // Dedicated Technical Call Section Calendar State
  const [showCallEmbed, setShowCallEmbed] = useState(false);
  const [showScheduler, setShowScheduler] = useState(true);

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
    } else {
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

  const jumpToTechnicalCall = () => {
    setShowCallEmbed(true);
    const el = document.getElementById("llamada-tecnica");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    setQuizError("");
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.phone.trim()) {
      setQuizError(
        isEs
          ? "Ingresa tu nombre, correo electrónico y teléfono para poder contactarte."
          : "Please enter your name, email address, and phone number so our team can reach you."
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
          lada: effectiveLada,
          phone: contactForm.phone.trim(),
          profile: quizAnswers.profile,
          solution: quizAnswers.solution,
          objective: quizAnswers.market || quizAnswers.profile,
          stage: quizAnswers.market,
          volume: contactForm.volume.trim(),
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
          market: quizAnswers.market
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
    setQuizAnswers({ profile: "", solution: "", market: "" });
    setContactForm({
      name: "",
      company: "",
      lada: "",
      phone: "",
      email: "",
      volume: "",
      fax_website: ""
    });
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
        ? {
            badge: "Ruta sugerida · Tequila a granel",
            focus: "Tequila 100% agave o mixto en autotanques certificados o IBC de 1,000 L, con reporte fisicoquímico y cromatografía en cada despacho."
          }
        : {
            badge: "Suggested Path · Bulk Tequila",
            focus: "100% Agave or Mixto tequila in certified road tankers or 1,000 L IBC totes, backed by lab COA and gas chromatography on every shipment."
          };
    }
    if (
      sol.includes("cambio") ||
      sol.includes("igualaci") ||
      sol.includes("switch") ||
      sol.includes("transition") ||
      prof.includes("existente") ||
      prof.includes("existing")
    ) {
      return isEs
        ? {
            badge: "Ruta sugerida · Cambio de destilería",
            focus: "Replicamos tu perfil actual con cromatografía de gases in-house y planeamos lotes de seguridad antes de transferir tu marca ante el CRT."
          }
        : {
            badge: "Suggested Path · Distillery Transition",
            focus: "In-house gas chromatography profile matching, planned buffer inventory, and guided CRT brand transfer with zero stockouts."
          };
    }
    if (sol.includes("co-packing") || sol.includes("envasado") || sol.includes("bottling")) {
      return isEs
        ? {
            badge: "Ruta sugerida · Envasado y co-packing",
            focus: "Envasado de exportación con llenado volumétrico, tapón irrellenable, etiquetado e inspección lumínica botella a botella."
          }
        : {
            badge: "Suggested Path · Export Co-Packing & Bottling",
            focus: "Export-ready bottling with precision volumetric filling, non-refillable closures, labeling, and bottle-by-bottle light-table inspection."
          };
    }
    return isEs
      ? {
          badge: "Ruta sugerida · Marca privada llave en mano",
          focus: "Formulación exclusiva bajo NDA, acompañamiento ante el CRT, el IMPI y el TTB, botella, etiqueta y preparación para exportar."
        }
      : {
          badge: "Suggested Path · Turnkey Private Label",
          focus: "Exclusive Tasting Lab formulation under NDA, guided CRT, trademark & US TTB filings, packaging sourcing, and export-ready bottling."
        };
  };

  // =========================================================================
  // 2. INFRASTRUCTURE, FAQS & CAL.COM SCHEDULERS
  // =========================================================================
  const [activeStation, setActiveStation] = useState(0);
  const [activeStationImage, setActiveStationImage] = useState(0);
  const [activeFaqTab, setActiveFaqTab] = useState("founders");
  const [openFaqKey, setOpenFaqKey] = useState("founders-0");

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
    mountCalInline("#cal-inline-post-quiz");
  }, [showScheduler, quizStep, showPostQuizCal]);

  useEffect(() => {
    if (!showScheduler || !showCallEmbed) return;
    mountCalInline("#cal-inline-section-v4");
  }, [showScheduler, showCallEmbed]);

  // =========================================================================
  // 3. BILINGUAL EDITORIAL DICTIONARY (ES APPROVED COPY + NATIVE EN SELL LINES)
  // =========================================================================
  const content = {
    es: {
      // §1 Hero
      heroEyebrow: "Destilería NOM 1633 · Los Altos de Jalisco · Desde 1992",
      heroH1: "Crea o escala tu marca de tequila",
      heroDesc:
        "Directo con destilería. Marca privada llave en mano, cambio de destilería y tequila a granel, respaldados por 3,600 ha de agave propio y acompañamiento ante el CRT, el IMPI y el TTB.",
      heroOriginLine:
        "Una destilería familiar de tres generaciones en Los Altos de Jalisco, cultivando agave desde 1992.",
      ctaPrimary: "Cuéntanos tu proyecto →",
      ctaSecondary: "Agenda 30 min con nuestro equipo de marcas privadas",
      ctaMicrocopy:
        "Confidencial bajo NDA · Primero entendemos tu proyecto; después te proponemos la ruta adecuada.",

      // Hero Diagnostic Card (4 consistent steps)
      quizEyebrow: "Diagnóstico de proyecto",
      quizStepBadge: (step) => `Paso ${step} de 4`,
      quizTitle: "Cuéntanos tu proyecto en 4 pasos para proponerte la ruta adecuada",
      quizNda: "Confidencial · NDA disponible para todo proyecto · NOM 1633 CRT",
      backBtn: "← Anterior",
      step1Title: "1. ¿En qué punto está tu proyecto?",
      step1Opts: [
        { title: "Nueva marca", desc: "Quiero crear mi marca desde cero" },
        { title: "Marca existente", desc: "Quiero cambiar de destilería sin quedarme sin inventario" },
        { title: "Distribuidor o importador", desc: "Quiero sumar tequila a mi portafolio" },
        { title: "Comprador a granel", desc: "Necesito volumen continuo con un perfil definido" }
      ],
      step2Title: "2. ¿Qué ruta necesitas?",
      step2Opts: [
        "Marca privada llave en mano",
        "Cambio de destilería e igualación de perfil",
        "Tequila a granel (100% agave o mixto)",
        "Envasado y co-packing de exportación"
      ],
      step3Title: "3. ¿Cuál es tu mercado meta principal?",
      step3Opts: [
        "Estados Unidos y Canadá",
        "México y Latinoamérica",
        "Unión Europea, Reino Unido o Suiza",
        "Asia u otros mercados internacionales"
      ],
      step4Title: "4. ¿Dónde te contacta nuestro equipo?",
      fieldName: "Nombre completo *",
      fieldCompany: "Empresa o marca",
      fieldEmail: "Correo electrónico *",
      fieldPhone: "WhatsApp o teléfono *",
      fieldVolume: "Volumen estimado o notas breves (opcional)",
      quizSubmitBtn: "Cuéntanos tu proyecto →",
      quizSubmitting: "Enviando...",
      quizSuccessTitle: "Diagnóstico recibido",
      quizSuccessDesc:
        "Nuestro equipo de marcas privadas ya tiene el contexto de tu proyecto y te contactará directamente para conocer tus necesidades, de forma confidencial y bajo NDA.",
      quizUnlockCalBtn: "Elegir fecha y hora para llamada de 30 min →",
      quizHideCalBtn: "Ocultar calendario",
      quizCalExternal: "Abrir calendario en nueva pestaña ↗",
      quizWaFollowup: "Dar seguimiento por WhatsApp",
      quizReset: "Nuevo diagnóstico",

      // §2 Trust Strip (100% verified data)
      trustItems: [
        "NOM 1633 CRT",
        "3,600 ha de agave propio",
        "13.5 M L de capacidad",
        "USDA Organic",
        "Orgánico UE",
        "Kosher KMD"
      ],

      // §3 Production Routes
      modelsEyebrow: "Rutas de producción",
      modelsTitle: "Tres modelos según tu escala",
      modelsSub: "Para fundadores, marcas activas y distribuidores de alto volumen.",
      models: [
        {
          num: "01",
          badge: "Nuevas marcas",
          featured: true,
          title: "Marca privada llave en mano",
          idealFor: "Tu marca completa, de la idea a la exportación.",
          bullets: [
            "Formulación exclusiva en nuestro Tasting Lab",
            "Acompañamiento ante el CRT, el IMPI y el TTB",
            "Proveeduría de botella, etiquetado y preparación para exportar",
            "Propiedad de tu receta y perfil sensorial bajo NDA"
          ],
          cta: "Empezar mi marca →",
          profileKey: "Nueva marca",
          solutionKey: "Marca privada llave en mano"
        },
        {
          num: "02",
          badge: "Marcas activas",
          featured: false,
          title: "Cambio de destilería",
          idealFor: "Cambia de maquila sin quedarte sin inventario.",
          bullets: [
            "Replicamos tu perfil actual con cromatografía de gases in-house",
            "Lotes de seguridad antes de transferir tu marca ante el CRT",
            "Transferencia oficial acompañada ante el CRT",
            "Respaldo de 3,600 ha de agave propio desde 1992"
          ],
          cta: "Planear mi transición →",
          profileKey: "Marca existente",
          solutionKey: "Cambio de destilería e igualación de perfil"
        },
        {
          num: "03",
          badge: "Gran volumen",
          featured: false,
          title: "Granel y co-packing",
          idealFor: "Volumen constante con un perfil definido, listo para envasar o exportar.",
          bullets: [
            "Tequila 100% agave o mixto en autotanques certificados o IBC de 1,000 L",
            "Reporte fisicoquímico, cromatografía de gases y certificado CRT por despacho",
            "Envasado de exportación: llenado volumétrico, tapón irrellenable y etiquetado.",
            "Inspección lumínica botella a botella en línea de alta precisión"
          ],
          cta: "Hablar de granel y co-packing →",
          profileKey: "Comprador a granel",
          solutionKey: "Tequila a granel (100% agave o mixto)",
          secondaryLink: { to: "/granel", label: "Ver tequila a granel →" }
        }
      ],

      // §4 Why Casa Loy (6 complete reasons from approved copy)
      whyEyebrow: "Por qué Casa Loy",
      whyTitle: "¿Por qué producir directo en Casa Loy?",
      whySub: "Calidad, costo y entrega continua, respaldados por infraestructura propia y trato directo.",
      risks: [
        {
          num: "01",
          title: "Sin retrasos en registros y etiquetas",
          desc: "Te acompañamos ante el CRT, el IMPI y el TTB para evitar rechazos de etiqueta o de aduana."
        },
        {
          num: "02",
          title: "Cambia sin quedarte sin inventario",
          desc: "Analizamos tu tequila actual con cromatografía de gases en nuestro laboratorio, replicamos su perfil y producimos lotes de seguridad antes de transferir la marca ante el CRT."
        },
        {
          num: "03",
          title: "Agave propio y capacidad para escalar",
          desc: "3,600 ha de agave propio desde 1992 (10.8 millones de agaves) y 13.5 M L de capacidad que protegen tu costo por litro y aseguran el abasto."
        },
        {
          num: "04",
          title: "Documentación lista para exportar",
          desc: "Certificados de exportación del CRT, acompañamiento ante el TTB y certificaciones USDA Organic, Orgánico UE y Kosher KMD en una sola destilería."
        },
        {
          num: "05",
          title: "Control en cada lote",
          desc: "Cada lote pasa análisis de laboratorio, validación sensorial y verificación regulatoria antes de envasarse o liberarse."
        },
        {
          num: "06",
          title: "Casa familiar, tres generaciones",
          desc: "Historia real, trato directo y alianzas de largo plazo con cada marca."
        }
      ],

      // §5 Methodology (7 phases including updated Phase 07)
      processEyebrow: "Metodología",
      processTitle: "De tu idea a la reorden, en 7 fases",
      processSub: "Un camino claro y acompañado de principio a fin.",
      processCta: "Empezar por el paso 1 →",
      processSteps: [
        {
          num: "01",
          title: "Diagnóstico",
          desc: "Analizamos volúmenes, mercado meta y especificaciones técnicas bajo NDA."
        },
        {
          num: "02",
          title: "Sesión técnica",
          desc: "Videollamada de 30 minutos con nuestro equipo de marcas privadas para conocer tu proyecto."
        },
        {
          num: "03",
          title: "Tasting lab",
          desc: "Te enviamos muestras hasta que apruebes tu perfil."
        },
        {
          num: "04",
          title: "Registro CRT",
          desc: "Trámites oficiales ante el CRT, el IMPI y el TTB, y aprobación de etiquetas."
        },
        {
          num: "05",
          title: "Destilación y QA",
          desc: "Producción a escala, cromatografía de gases lote por lote y envasado."
        },
        {
          num: "06",
          title: "Exportación",
          desc: "Acompañamiento logístico y aduanal, certificados del CRT y documentación fitosanitaria."
        },
        {
          num: "07",
          title: "Postventa y escala",
          desc: "Reórdenes programadas, optimización continua de márgenes y soporte técnico permanente."
        }
      ],

      // §6 Inside Casa Loy (9 clearly numbered stations)
      insideEyebrow: "Ayotlán, Los Altos de Jalisco",
      insideTitle: "Dentro de Casa Loy",
      insideSub:
        "Recorre nuestra destilería en Ayotlán, Jalisco: 9 estaciones propias bajo un mismo techo, de la jima al envasado de exportación.",
      insideClosingNote:
        "¿Tu proyecto ya está formalizado? Visita en persona los hornos, autoclaves, alambiques y el laboratorio.",
      insideSummaryToggle: "Ver resumen técnico de las 9 estaciones +",

      // §7 Certifications & Responsible Production
      sustEyebrow: "Estándares globales",
      sustTitle: "Certificaciones y producción responsable",
      sustSub:
        "Certificaciones vigentes para vender tu marca en EE.UU., la Unión Europea y canales especializados, con una operación responsable que respalda tu historia.",
      certColumnEyebrow: "Documentación lista para exportar",
      certColumnTitle: "Certificaciones oficiales",
      certSellLine:
        "Abre mercados sin fricción regulatoria: CRT, USDA Organic, Orgánico UE y Kosher KMD en una sola destilería.",
      sustColumnEyebrow: "Sustentabilidad",
      sustColumnTitle: "Una producción responsable que tu marca puede contar",

      // §8 Team
      teamEyebrow: "Trato directo · sin intermediarios",
      teamTitle: "El equipo detrás de tu proyecto",
      teamIntro:
        "Detrás de cada proyecto trabajan ejecutivos, project managers, maestros tequileros, laboratorio y control de calidad, cumplimiento regulatorio y coordinación de exportación. Luis y Fernanda son tu contacto directo.",
      teamCardCta: "Ver tarjeta digital",

      // §9 Dedicated Technical Call Block (New between Team & FAQs)
      callEyebrow: "Consultoría directa · 30 minutos",
      callTitle: "Platica tu proyecto con nuestro equipo de marcas privadas",
      callDesc:
        "Una videollamada de 30 minutos con Luis Loy Bermudez, Head of Private Labels & Bulk Tequila, o con Fernanda Quintana, KAE of Private Labels, Bulk & Emerging Markets, para conocer tu proyecto: volúmenes, mercado meta y especificaciones.",
      callBtn: "Elegir fecha y hora →",
      callBtnHide: "Ocultar calendario",
      callMicrocopy: "Confidencial · NDA disponible para todo proyecto",
      callExternalLink: "Abrir en nueva pestaña ↗",

      // §10 FAQs
      faqEyebrow: "Preguntas frecuentes",
      faqTitle: "Respuestas claras antes de empezar",
      tabFounders: "Fundadores",
      tabExisting: "Cambio de destilería",
      tabBulk: "Compradores a granel",

      // §11 Closing CTA & Sticky Bar
      finalCtaEyebrow: "Origen real · NOM 1633",
      finalCtaTitle: "Da el primer paso directo con la destilería",
      finalCtaDesc:
        "Completa el diagnóstico y nuestro equipo te contacta para conocer tu proyecto, de forma confidencial y bajo NDA.",
      stickyBtn: "Cuéntanos tu proyecto →"
    },
    en: {
      // §1 Hero (Native US/International B2B Spirits Sell Lines)
      heroEyebrow: "NOM 1633 Distillery · Highlands of Jalisco · Since 1992",
      heroH1: "Launch or Scale Your Tequila Brand",
      heroDesc:
        "Direct with the distillery. Turnkey private label, seamless distillery transitions, and bulk tequila—backed by 3,600 ha of estate-grown agave and hands-on CRT, trademark, and US TTB guidance.",
      heroOriginLine:
        "A three-generation family distillery in the Highlands of Jalisco, cultivating estate agave since 1992.",
      ctaPrimary: "Tell Us About Your Project →",
      ctaSecondary: "Book 30 Min With Our Private Label Team",
      ctaMicrocopy:
        "Confidential under NDA · First we understand your project; then we map the right production path.",

      // Hero Diagnostic Card (4 consistent steps)
      quizEyebrow: "Project Diagnostic",
      quizStepBadge: (step) => `Step ${step} of 4`,
      quizTitle: "Tell us about your project in 4 quick steps so we can map your right path",
      quizNda: "Confidential · NDA available for every project · NOM 1633 CRT",
      backBtn: "← Back",
      step1Title: "1. Where is your tequila project today?",
      step1Opts: [
        { title: "Founders & New Brands", desc: "Building my tequila brand from the ground up" },
        { title: "Existing Brands", desc: "Switching distilleries without running out of stock" },
        { title: "Importers & Distributors", desc: "Adding tequila to my commercial portfolio" },
        { title: "Bulk Tequila Buyers", desc: "Sourcing steady volume to a defined sensory profile" }
      ],
      step2Title: "2. Which production path fits your needs?",
      step2Opts: [
        "Turnkey Private Label",
        "Distillery Transition & Liquid Matching",
        "Bulk Tequila Supply (100% Agave or Mixto)",
        "Export Bottling & Co-Packing"
      ],
      step3Title: "3. What is your primary target market?",
      step3Opts: [
        "United States & Canada",
        "Mexico & Latin America",
        "European Union, UK & Switzerland",
        "Asia & Other Global Markets"
      ],
      step4Title: "4. Where should our private label team reach you?",
      fieldName: "Full name *",
      fieldCompany: "Company or brand",
      fieldEmail: "Work email *",
      fieldPhone: "Phone or WhatsApp *",
      fieldVolume: "Estimated volume or brief project notes (optional)",
      quizSubmitBtn: "Tell Us About Your Project →",
      quizSubmitting: "Submitting...",
      quizSuccessTitle: "Diagnostic Received",
      quizSuccessDesc:
        "Our Private Label & Bulk team has your project brief and will reach out directly to understand your goals—confidentially and under NDA.",
      quizUnlockCalBtn: "Choose a Date & Time for a 30-Min Call →",
      quizHideCalBtn: "Hide calendar",
      quizCalExternal: "Open calendar in new tab ↗",
      quizWaFollowup: "Follow up on WhatsApp",
      quizReset: "Start a new diagnostic",

      // §2 Trust Strip (100% verified data)
      trustItems: [
        "NOM 1633 CRT",
        "3,600 ha Estate Agave",
        "13.5M L Capacity",
        "USDA Organic",
        "EU Organic",
        "Kosher KMD"
      ],

      // §3 Production Routes
      modelsEyebrow: "Production Paths",
      modelsTitle: "Three Clear Models Built for Your Scale",
      modelsSub: "Structured for ambitious founders, active brands switching producers, and high-volume buyers.",
      models: [
        {
          num: "01",
          badge: "New Brands",
          featured: true,
          title: "Turnkey Private Label",
          idealFor: "Your complete tequila brand—from concept to export.",
          bullets: [
            "Custom liquid formulation in our in-house Tasting Lab",
            "Guided CRT, trademark, and US TTB label filings",
            "Bottle sourcing, labeling, and export-ready preparation",
            "Full ownership of your recipe and sensory profile under NDA"
          ],
          cta: "Start My Brand →",
          profileKey: "Founders & New Brands",
          solutionKey: "Turnkey Private Label"
        },
        {
          num: "02",
          badge: "Active Brands",
          featured: false,
          title: "Distillery Transition",
          idealFor: "Switch distilleries without ever running out of stock.",
          bullets: [
            "Exact liquid replication via in-house gas chromatography",
            "Buffer inventory built before transferring your brand at the CRT",
            "Hands-on CRT brand transfer coordination",
            "Backed by 3,600 ha of estate-grown agave since 1992"
          ],
          cta: "Plan My Transition →",
          profileKey: "Existing Brands",
          solutionKey: "Distillery Transition & Liquid Matching"
        },
        {
          num: "03",
          badge: "High Volume",
          featured: false,
          title: "Bulk Tequila & Co-Packing",
          idealFor: "Consistent volume to your exact profile, ready to bottle or ship.",
          bullets: [
            "100% Agave or Mixto in certified road tankers or 1,000 L IBC totes",
            "Physicochemical COA, gas chromatography, and CRT paperwork on every shipment",
            "Export bottling: volumetric filling, non-refillable closures, and labeling",
            "Bottle-by-bottle light-table inspection on a high-precision line"
          ],
          cta: "Discuss Bulk & Co-Packing →",
          profileKey: "Bulk Tequila Buyers",
          solutionKey: "Bulk Tequila Supply (100% Agave or Mixto)",
          secondaryLink: { to: "/bulk", label: "Explore Bulk Tequila →" }
        }
      ],

      // §4 Why Casa Loy (6 complete reasons — native B2B sell lines)
      whyEyebrow: "Why Casa Loy",
      whyTitle: "Why Produce Directly With Casa Loy?",
      whySub: "Liquid consistency, protected margins, and dependable supply—backed by estate infrastructure and direct leadership.",
      risks: [
        {
          num: "01",
          title: "No registration or label delays",
          desc: "We guide you through CRT, trademark, and US TTB filings to prevent costly label holds and customs rejections."
        },
        {
          num: "02",
          title: "Switch producers with zero stockouts",
          desc: "Our in-house lab maps your current liquid via gas chromatography, replicates the profile, and builds buffer stock prior to your CRT transfer."
        },
        {
          num: "03",
          title: "Estate agave and capacity to scale",
          desc: "3,600 ha of estate-grown agave since 1992 (10.8M plants) and 13.5M L of capacity that protect your per-liter cost and continuity."
        },
        {
          num: "04",
          title: "Export-ready credentials under one roof",
          desc: "CRT export clearance, US TTB formula guidance, and active USDA Organic, EU Organic, and Kosher KMD certifications in one distillery."
        },
        {
          num: "05",
          title: "Batch-by-batch quality control",
          desc: "Every single lot clears analytical lab testing, sensory panel sign-off, and regulatory verification before bottling or release."
        },
        {
          num: "06",
          title: "Three-generation family distillery",
          desc: "Real Highlands heritage, direct access to decision-makers, and long-term partnerships built to grow with your brand."
        }
      ],

      // §5 Methodology (7 clear phases)
      processEyebrow: "How We Work",
      processTitle: "From Concept to Reorder in 7 Phases",
      processSub: "Clear milestones and hands-on execution from your first conversation to recurring production.",
      processCta: "Start With Step 1 →",
      processSteps: [
        {
          num: "01",
          title: "Diagnostic",
          desc: "We align on target market, projected volumes, and technical specifications under NDA."
        },
        {
          num: "02",
          title: "Technical Session",
          desc: "A 30-minute video call with our private label team to understand your goals and map the right route."
        },
        {
          num: "03",
          title: "Tasting Lab",
          desc: "We ship custom or matched sensory samples until you approve your final profile."
        },
        {
          num: "04",
          title: "CRT & TTB Compliance",
          desc: "Official CRT, trademark, and US TTB filings alongside full label approval support."
        },
        {
          num: "05",
          title: "Distilling & QA",
          desc: "Scale production, lot-by-lot gas chromatography, and precision export bottling."
        },
        {
          num: "06",
          title: "Export & Clearance",
          desc: "Logistics and customs coordination, CRT export certificates, and phytosanitary documentation."
        },
        {
          num: "07",
          title: "Post-Sale & Scale",
          desc: "Scheduled reorders, continuous margin optimization, and permanent technical support."
        }
      ],

      // §6 Inside Casa Loy (9 clearly numbered stations)
      insideEyebrow: "Ayotlán, Highlands of Jalisco",
      insideTitle: "Inside Casa Loy",
      insideSub:
        "Tour our distillery in Ayotlán, Jalisco: 9 in-house stations under one roof, from estate harvest to export bottling.",
      insideClosingNote:
        "Formalized project? Visit our stone ovens, autoclaves, pot stills, and analytical lab in person.",
      insideSummaryToggle: "View technical overview of all 9 stations +",

      // §7 Certifications & Responsible Production
      sustEyebrow: "Global Standards",
      sustTitle: "Export Certifications & Responsible Production",
      sustSub:
        "Active certifications built for the US, the European Union, and specialty channels—paired with responsible operations your brand can stand behind.",
      certColumnEyebrow: "Export-Ready Credentials",
      certColumnTitle: "Official Certifications",
      certSellLine:
        "Open global markets without regulatory friction—CRT, USDA Organic, EU Organic, and Kosher KMD in one distillery.",
      sustColumnEyebrow: "Sustainability",
      sustColumnTitle: "Responsible production your brand can proudly share",

      // §8 Team
      teamEyebrow: "Direct Access · No Brokers",
      teamTitle: "The Team Behind Your Project",
      teamIntro:
        "Behind every brand is a full distillery team—account executives, project managers, master distillers, QA chemists, regulatory specialists, and export coordinators. Luis and Fernanda are your direct contacts.",
      teamCardCta: "View Digital Card",

      // §9 Dedicated Technical Call Block (New between Team & FAQs)
      callEyebrow: "Direct Consultation · 30 Minutes",
      callTitle: "Talk Through Your Project With Our Private Label Team",
      callDesc:
        "A 30-minute video call with Luis Loy Bermudez, Head of Private Labels & Bulk Tequila, or Fernanda Quintana, KAE of Private Labels, Bulk & Emerging Markets, to review your project: volumes, target market, and technical specs.",
      callBtn: "Choose a Date & Time →",
      callBtnHide: "Hide calendar",
      callMicrocopy: "Confidential · NDA available for every project",
      callExternalLink: "Open in new tab ↗",

      // §10 FAQs
      faqEyebrow: "Frequently Asked Questions",
      faqTitle: "Straight Answers Before You Start",
      tabFounders: "Founders",
      tabExisting: "Switching Distillery",
      tabBulk: "Bulk Buyers",

      // §11 Closing CTA & Sticky Bar
      finalCtaEyebrow: "Real Highlands Origin · NOM 1633",
      finalCtaTitle: "Take the First Step Directly With the Distillery",
      finalCtaDesc:
        "Complete the 4-step diagnostic and our team will reach out directly to learn about your project—confidentially and under NDA.",
      stickyBtn: "Tell Us About Your Project →"
    }
  };

  const t = content[lang] || content.es;
  const routeSummary = getRecommendedRouteSummary();

  // =========================================================================
  // 4. 9 VERIFIED DISTILLERY STATIONS (NUMBERED 01–09 SO ALL 9 ARE VISIBLE)
  // =========================================================================
  const stations = [
    {
      num: "01",
      tag: isEs ? "Destilería" : "Distillery",
      name: isEs ? "Nuestra destilería" : "Our Distillery",
      images: [
        {
          src: "/Casa Loy Tequilera Naves.webp",
          label: isEs ? "Destilería" : "Distillery",
          copperTag: isEs ? "01 · NUESTRA DESTILERÍA" : "01 · OUR DISTILLERY",
          whiteTag: isEs ? "Ayotlán, Los Altos de Jalisco" : "Ayotlán, Highlands of Jalisco",
          desc: isEs
            ? "Instalaciones propias en Ayotlán con estructura industrial, herencia familiar de tres generaciones y trato directo."
            : "Family-owned distillery in Ayotlán combining industrial reliability, three generations of heritage, and direct leadership.",
          specs: isEs ? ["Los Altos", "Ayotlán", "NOM 1633"] : ["Highlands", "Ayotlán", "NOM 1633"]
        },
        {
          src: "/Empleado Casa Loy Tequilera en campos de Ayotlán.webp",
          label: isEs ? "Nuestra gente" : "Our People",
          copperTag: isEs ? "01 · PERSONAS REALES" : "01 · REAL PEOPLE",
          whiteTag: isEs ? "Acompañamiento técnico" : "Hands-On Guidance",
          desc: isEs
            ? "Seguimiento cercano de ejecutivos, project managers, maestros tequileros, laboratorio de calidad y coordinación de exportación."
            : "Dedicated guidance from executives, project managers, master distillers, QA chemists, and export coordinators.",
          specs: isEs ? ["Trato directo", "Maestros tequileros"] : ["Direct Access", "Master Distillers"]
        }
      ]
    },
    {
      num: "02",
      tag: isEs ? "Jima" : "Harvest",
      name: isEs ? "Campos de agave y jima" : "Estate Agave & Harvest",
      images: [
        {
          src: "/Campo de Agave Ayotlán Casa Loy Tequilera.webp",
          label: isEs ? "Campos" : "Estate Fields",
          copperTag: isEs ? "02 · CAMPOS DE AGAVE" : "02 · ESTATE FIELDS",
          whiteTag: isEs ? "3,600 ha de agave propio" : "3,600 ha Estate Agave",
          desc: isEs
            ? "3,600 ha de cultivo propio en suelos rojos volcánicos de Los Altos de Jalisco, cultivando agave desde 1992."
            : "3,600 ha of estate-grown Blue Weber agave in red volcanic Highland soils, cultivated continuously since 1992.",
          specs: isEs ? ["3,600 ha", "Suelo volcánico", "Desde 1992"] : ["3,600 ha", "Volcanic Soil", "Since 1992"]
        },
        {
          src: "/Jima.webp",
          label: isEs ? "Jima baja" : "Close-Shave Harvest",
          copperTag: isEs ? "02 · JIMA DE AGAVE" : "02 · HARVESTING",
          whiteTag: isEs ? "6–7 años de maduración" : "6–7 Year Maturity",
          desc: isEs
            ? "Jima baja en agaves maduros para concentrar azúcares nobles y grados Brix óptimos."
            : "Close-shave harvesting on mature 6–7 year agaves to isolate sweet cores and peak natural Brix sugars.",
          specs: isEs ? ["Jima baja", "Grados Brix"] : ["Close-Shave", "Peak Brix"]
        }
      ]
    },
    {
      num: "03",
      tag: isEs ? "Cocimiento" : "Cooking",
      name: isEs ? "Hornos, autoclaves y serpentín" : "Ovens, Autoclaves & Steam",
      images: [
        {
          src: "/Cocimiento de Agave.webp",
          label: isEs ? "Hornos de piedra" : "Stone Ovens",
          copperTag: isEs ? "03 · HORNOS DE MAMPOSTERÍA" : "03 · STONE OVENS",
          whiteTag: isEs ? "Perfil tradicional" : "Traditional Profile",
          desc: isEs
            ? "Cocimiento lento al vapor en hornos de mampostería para notas profundas de agave cocido, caramelo y miel."
            : "Slow steam roasting in masonry stone ovens for rich cooked-agave, caramel, and honey depth.",
          specs: isEs ? ["Mampostería", "Artesanal"] : ["Masonry Ovens", "Craft"]
        },
        {
          src: "/Autoclaves Acero Inoxidable Casa Loy.jpg",
          label: isEs ? "Autoclave" : "Autoclaves",
          copperTag: isEs ? "03 · AUTOCLAVE" : "03 · AUTOCLAVE",
          whiteTag: isEs ? "Perfil consistente" : "Consistent Profile",
          desc: isEs
            ? "Cocción controlada de alta eficiencia para perfiles limpios, suaves y repetibles."
            : "Precision stainless-steel cooking for clean, smooth, highly repeatable commercial profiles.",
          specs: isEs ? ["Repetibilidad", "Escalable"] : ["Repeatable", "Scalable"]
        },
        {
          src: "/Cocedores Serpentin Vapor Tequila Casa Loy.jpg",
          label: isEs ? "Serpentín" : "Steam-Coil",
          copperTag: isEs ? "03 · SERPENTÍN DE VAPOR" : "03 · STEAM-COIL",
          whiteTag: isEs ? "Escala comercial" : "Commercial Scale",
          desc: isEs
            ? "Cocimiento controlado de jugo crudo con alta eficiencia para gran volumen y perfiles uniformes."
            : "Controlled raw-juice steam cooking engineered for commercial consistency at scale.",
          specs: isEs ? ["Alto volumen", "Consistencia"] : ["High Volume", "Consistent"]
        }
      ]
    },
    {
      num: "04",
      tag: isEs ? "Molienda" : "Milling",
      name: isEs ? "Tahona, molino y extracción en crudo" : "Tahona, Screw Mill & Raw",
      images: [
        {
          src: "/Tahona Agave Molienda.webp",
          label: isEs ? "Tahona" : "Tahona",
          copperTag: isEs ? "04 · TAHONA VOLCÁNICA" : "04 · VOLCANIC TAHONA",
          whiteTag: isEs ? "Molienda ancestral" : "Ancestral Milling",
          desc: isEs
            ? "Molienda en piedra volcánica para perfiles artesanales, expresivos y de autor."
            : "Volcanic stone wheel crushing for expressive, craft-forward and signature agave profiles.",
          specs: isEs ? ["Piedra volcánica", "Craft"] : ["Volcanic Stone", "Craft"]
        },
        {
          src: "/Molino Rosh Molienda Agave Casa Loy.jpg",
          label: isEs ? "Molino de tornillo" : "Screw Mill",
          copperTag: isEs ? "04 · MOLINO DE TORNILLO" : "04 · SCREW MILL",
          whiteTag: isEs ? "Extracción noble" : "Gentle Extraction",
          desc: isEs
            ? "Prensado continuo de inspiración vinícola para jugos limpios y equilibrados."
            : "Continuous gentle pressing delivering clean, balanced agave extraction without bitterness.",
          specs: isEs ? ["Prensado noble", "Equilibrio"] : ["Gentle Press", "Balanced"]
        },
        {
          src: "/Molino Desgarrador Agave.jpg",
          label: isEs ? "Extracción en crudo" : "Raw Extraction",
          copperTag: isEs ? "04 · EXTRACCIÓN EN CRUDO" : "04 · RAW EXTRACTION",
          whiteTag: isEs ? "Volumen escalable" : "Scalable Volume",
          desc: isEs
            ? "Ruta eficiente para marcas comerciales y programas a granel que exigen uniformidad lote a lote."
            : "High-efficiency extraction built for commercial brands and bulk programs requiring tight uniformity.",
          specs: isEs ? ["Gran escala", "Uniformidad"] : ["High Scale", "Uniformity"]
        }
      ]
    },
    {
      num: "05",
      tag: isEs ? "Fermentación" : "Fermentation",
      name: isEs ? "Fermentación abierta y cerrada" : "Open & Closed Fermentation",
      images: [
        {
          src: "/Fermentación.webp",
          label: isEs ? "Abierta" : "Open-Air",
          copperTag: isEs ? "05 · FERMENTACIÓN ABIERTA" : "05 · OPEN FERMENTATION",
          whiteTag: isEs ? "Perfil expresivo" : "Expressive Aromatics",
          desc: isEs
            ? "Tanques abiertos de acero inoxidable que potencian la complejidad aromática natural del terroir."
            : "Open stainless tanks amplifying natural Highlands terroir and aromatic complexity.",
          specs: isEs ? ["Tanques abiertos", "Terroir"] : ["Open Tanks", "Terroir"]
        },
        {
          src: "/Tanques Fermentacion Cerrada Acero Casa Loy.jpg",
          label: isEs ? "Cerrada" : "Closed",
          copperTag: isEs ? "05 · FERMENTACIÓN CERRADA" : "05 · CLOSED FERMENTATION",
          whiteTag: isEs ? "Control térmico" : "Thermal Control",
          desc: isEs
            ? "Batería cerrada con control térmico para perfiles limpios, estables y reproducibles en cada lote."
            : "Temperature-controlled closed tanks ensuring crisp, repeatable liquid character lot after lot.",
          specs: isEs ? ["Estabilidad", "Lote a lote"] : ["Stability", "Batch-to-Batch"]
        }
      ]
    },
    {
      num: "06",
      tag: isEs ? "Destilación" : "Distillation",
      name: isEs ? "Cobre, platillos y columnas" : "Copper, Plates & Columns",
      images: [
        {
          src: "/Destilación.webp",
          label: isEs ? "Alambiques de cobre" : "Copper Pots",
          copperTag: isEs ? "06 · ALAMBIQUES DE COBRE" : "06 · COPPER POT STILLS",
          whiteTag: isEs ? "Carácter de autor" : "Signature Character",
          desc: isEs
            ? "Doble destilación en cobre puro para mayor textura, cuerpo y elegancia tradicional."
            : "Double distillation in pure copper pot stills for rich mouthfeel and traditional elegance.",
          specs: isEs ? ["100% cobre", "Craft"] : ["Pure Copper", "Craft"]
        },
        {
          src: "/Alambiques Acero Inoxidable Platillos Cobre Casa Loy.jpg",
          label: isEs ? "Acero y cobre" : "Stainless + Copper",
          copperTag: isEs ? "06 · ACERO Y PLATILLOS DE COBRE" : "06 · STAINLESS + COPPER",
          whiteTag: isEs ? "Perfil balanceado" : "Balanced Profile",
          desc: isEs
            ? "Precisión del acero inoxidable con interacción de cobre para expresiones suaves y equilibradas."
            : "Stainless precision paired with copper plates for clean, smooth, balanced spirits.",
          specs: isEs ? ["Suavidad", "Balance"] : ["Smooth", "Balanced"]
        },
        {
          src: "/Columnas Destilacion Tequila Casa Loy.jpg",
          label: isEs ? "Columnas" : "Columns",
          copperTag: isEs ? "06 · COLUMNAS CONTINUAS" : "06 · CONTINUOUS COLUMNS",
          whiteTag: isEs ? "Producción escalable" : "Scalable Output",
          desc: isEs
            ? "Destilación continua de alta pureza diseñada para crecimiento comercial y exportación."
            : "High-purity continuous distillation engineered for commercial growth and global export.",
          specs: isEs ? ["Alta pureza", "Exportación"] : ["High Purity", "Export Ready"]
        }
      ]
    },
    {
      num: "07",
      tag: isEs ? "Maduración" : "Aging",
      name: isEs ? "Cava subterránea de barricas" : "Underground Barrel Cellar",
      images: [
        {
          src: "/Pasillo Cava de Añejamiento.webp",
          label: isEs ? "Cava subterránea" : "Cellar",
          copperTag: isEs ? "07 · CAVA SUBTERRÁNEA" : "07 · UNDERGROUND CELLAR",
          whiteTag: isEs ? "Microclima estable" : "Stable Microclimate",
          desc: isEs
            ? "Bóveda subterránea de temperatura y humedad estables para maduración pausada y uniforme."
            : "Vaulted underground cellar maintaining steady temperature and humidity for slow, uniform aging.",
          specs: isEs ? ["Cava subterránea", "Maduración controlada"] : ["Underground Cellar", "Controlled Aging"]
        },
        {
          src: "/Cava de Añejamiento.webp",
          label: isEs ? "Barricas" : "Barrels",
          copperTag: isEs ? "07 · PROGRAMA DE BARRICAS" : "07 · BARREL PROGRAM",
          whiteTag: isEs ? "Americano · Bourbon · Francés" : "American · Bourbon · French",
          desc: isEs
            ? "Reposado, Añejo, Extra Añejo y Cristalino en barricas seleccionadas de roble americano, bourbon y francés."
            : "Reposado, Añejo, Extra Añejo, and Cristalino aged in select American, ex-Bourbon, and French oak.",
          specs: isEs ? ["Roble americano", "Bourbon", "Francés"] : ["American", "Bourbon", "French Oak"]
        }
      ]
    },
    {
      num: "08",
      tag: isEs ? "Control y cata" : "Lab & Tasting",
      name: isEs ? "Laboratorio y Tasting Lab" : "Analytical & Tasting Lab",
      images: [
        {
          src: "/Laboratorio Maquilas.webp",
          label: isEs ? "Cromatografía" : "Analytical Lab",
          copperTag: isEs ? "08 · LABORATORIO DE CALIDAD" : "08 · ANALYTICAL LAB",
          whiteTag: isEs ? "Cromatografía lote por lote" : "Batch Gas Chromatography",
          desc: isEs
            ? "Cromatografía de gases y análisis fisicoquímicos in-house bajo la NOM-006-SCFI antes de liberar cada lote."
            : "In-house gas chromatography and physicochemical COAs under NOM-006-SCFI prior to every release.",
          specs: isEs ? ["Cromatografía", "COA oficial"] : ["Gas Chromatography", "Official COA"]
        },
        {
          src: "/Recorrido Diamante Cava Cata.webp",
          label: isEs ? "Tasting Lab" : "Tasting Lab",
          copperTag: isEs ? "08 · TASTING LAB" : "08 · TASTING LAB",
          whiteTag: isEs ? "Validación sensorial" : "Sensory Validation",
          desc: isEs
            ? "Catas guiadas con nuestros maestros tequileros y envío de muestras hasta que apruebes tu perfil."
            : "Guided tastings with our master distillers and iterative sample rounds until you lock your signature flavor.",
          specs: isEs ? ["Panel sensorial", "Muestras"] : ["Sensory Panel", "Formula Lock"]
        }
      ]
    },
    {
      num: "09",
      tag: isEs ? "Envasado y calidad" : "Bottling & QA",
      name: isEs ? "Envasado de exportación y calidad" : "Export Bottling & QA",
      images: [
        {
          src: "/Linea Embotellado Tanque Envasado Casa Loy.jpg",
          label: isEs ? "Línea de envasado" : "Bottling Line",
          copperTag: isEs ? "09 · ENVASADO DE EXPORTACIÓN" : "09 · EXPORT BOTTLING",
          whiteTag: isEs ? "Llenado volumétrico de precisión" : "Precision Volumetric Filling",
          desc: isEs
            ? "Envasado de exportación en línea de alta precisión: llenado volumétrico, tapón irrellenable y etiquetado."
            : "High-precision export bottling line featuring volumetric filling, non-refillable closures, and labeling.",
          specs: isEs ? ["Llenado volumétrico", "Tapón irrellenable", "Etiquetado"] : ["Volumetric Fill", "Non-Refillable", "Export Labeling"]
        },
        {
          src: "/Embotellado 2.webp",
          label: isEs ? "Inspección lumínica" : "Light-Table QA",
          copperTag: isEs ? "09 · INSPECCIÓN LUMÍNICA" : "09 · OPTICAL QA",
          whiteTag: isEs ? "Botella a botella" : "Bottle-by-Bottle",
          desc: isEs
            ? "Inspección lumínica individual, colocación de marbete y verificación regulatoria previa al despacho."
            : "Individual light-table optical inspection, tax-strip verification, and final export release QA.",
          specs: isEs ? ["Mesa lumínica", "Exportación"] : ["Light Table", "Export Ready"]
        }
      ]
    }
  ];

  // =========================================================================
  // 5. VERIFIED B2B FAQS (ALL RENDERED IN DOM FOR SEO & GEO)
  // =========================================================================
  const faqData = {
    founders: [
      {
        q: isEs
          ? "¿Cómo empiezo mi marca de tequila desde cero?"
          : "How do I start my own tequila brand from scratch?",
        a: isEs
          ? "Definimos contigo el perfil de sabor, el alcance y el mercado meta. Después te guiamos paso a paso: formulación en nuestro Tasting Lab, trámites ante el CRT, el IMPI y el TTB, botella, etiqueta y preparación para exportar."
          : "We start by aligning on your target flavor profile, scope, and destination market. From there, we walk you through every step: Tasting Lab formulation, CRT, trademark, and US TTB filings, glass and packaging, labeling, and export prep."
      },
      {
        q: isEs
          ? "¿De quién es la fórmula de mi tequila?"
          : "Who legally owns my tequila formula?",
        a: isEs
          ? "Tuya y de tu empresa. Tu marca es dueña de su perfil sensorial y su receta; firmamos NDA y acuerdos de propiedad intelectual desde el primer día."
          : "You and your company do. Your brand retains full ownership of its recipe and sensory profile—we execute an NDA and IP protection agreement from day one."
      },
      {
        q: isEs
          ? "¿Puedo visitar la destilería?"
          : "Can I visit the distillery in Jalisco?",
        a: isEs
          ? "Sí. Los proyectos formalizados pueden hacer visitas técnicas y auditorías para conocer hornos, autoclaves, alambiques y laboratorio."
          : "Yes. Formalized projects are welcome for technical visits and audits to inspect our stone ovens, autoclaves, pot stills, and analytical lab in person."
      }
    ],
    existing: [
      {
        q: isEs
          ? "¿Cómo evitan que me quede sin inventario si cambio de maquila?"
          : "How do you prevent stockouts when I switch distilleries?",
        a: isEs
          ? "Armamos un cronograma de transición: analizamos tu destilado actual con cromatografía de gases para replicar su sabor y producimos lotes de seguridad antes de transferir la marca ante el CRT."
          : "We build a structured transition timeline: our lab analyzes your existing spirit via gas chromatography to replicate its exact profile, and we produce buffer inventory before executing your CRT brand transfer."
      },
      {
        q: isEs
          ? "¿Pueden crear un perfil de autor exclusivo?"
          : "Can you develop an exclusive signature profile for my brand?",
        a: isEs
          ? "Sí. Tu perfil queda protegido por contrato: no se replica ni se comparte con ninguna otra marca."
          : "Yes. Your custom profile is contractually protected—it is never replicated or shared with any other brand."
      },
      {
        q: isEs
          ? "¿Cómo aseguran el abasto de agave al escalar?"
          : "How do you protect agave supply as my brand scales?",
        a: isEs
          ? "Cultivamos 3,600 ha de agave propio desde 1992 en Los Altos de Jalisco y contamos con 13.5 M L de capacidad, protegiendo tu costo por litro y la continuidad de tu producción."
          : "We farm 3,600 ha of estate-grown agave in the Highlands of Jalisco—cultivated since 1992—alongside 13.5M L of production capacity to protect your per-liter cost and long-term continuity."
      }
    ],
    bulk: [
      {
        q: isEs
          ? "¿El granel incluye certificados de análisis por lote?"
          : "Does bulk tequila include batch Certificates of Analysis?",
        a: isEs
          ? "Sí. Cada despacho de 100% agave o mixto, en autotanque o IBC de 1,000 L, sale con reporte fisicoquímico y cromatografía de gases."
          : "Yes. Every 100% Agave or Mixto shipment—whether in certified road tankers or 1,000 L IBC totes—leaves with a physicochemical COA and gas chromatography report."
      },
      {
        q: isEs
          ? "¿Qué respaldo da la NOM 1633?"
          : "What backing does NOM 1633 provide?",
        a: isEs
          ? "Es nuestro registro autorizado ante el CRT: garantiza autenticidad de origen y apego a la NOM-006-SCFI, y nos permite certificar para exportar a EE.UU., Europa y Asia."
          : "NOM 1633 is our official authorization with Mexico's Tequila Regulatory Council (CRT). It guarantees authentic origin, NOM-006-SCFI compliance, and full export certification for the US, Europe, and Asia."
      },
      {
        q: isEs
          ? "¿Qué certificaciones tienen vigentes para exportar?"
          : "Which active certifications do you hold for export?",
        a: isEs
          ? "Contamos con NOM 1633 del CRT, USDA Organic para el mercado de EE.UU., Orgánico Unión Europea (27 países de la UE y Suiza) y Kosher KMD."
          : "We hold NOM 1633 CRT authorization, USDA Organic for the US market, EU Organic equivalence (all 27 EU nations and Switzerland), and Kosher KMD certification."
      }
    ]
  };

  return (
    <div className="bg-[#fcf9f3] text-[#1c1c18] pb-20 md:pb-0">
      {/* =====================================================================
          §1. CINEMATIC EDITORIAL HERO + 4-STEP DIAGNOSTIC (CASA LOY SITE DNA)
          ===================================================================== */}
      <section className="relative min-h-[92vh] w-full bg-zinc-950 overflow-hidden flex items-center pt-28 sm:pt-32 pb-16 lg:pb-20">
        <div className="absolute inset-0 z-0">
          <img
            src="/Naves Industriales Casa Loy Tequilera.webp"
            alt={
              isEs
                ? "Destilería Casa Loy Tequilera NOM 1633 en Ayotlán, Jalisco"
                : "Casa Loy NOM 1633 Tequila Distillery in Ayotlán, Jalisco"
            }
            className="w-full h-full object-cover brightness-[0.68]"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/65 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/78 via-black/48 to-black/35 pointer-events-none" />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-12 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 items-center">
            {/* LEFT COLUMN: EDITORIAL HERO COPY MATCHING CASA LOY SITE */}
            <div className="lg:col-span-6 text-left space-y-5 sm:space-y-6 animate-slide-left-right">
              <span className="font-navigation text-[11px] sm:text-xs uppercase tracking-[0.3em] text-[#FDA377] font-semibold block">
                {t.heroEyebrow}
              </span>

              <h1 className="font-serif text-[clamp(40px,4.8vw,64px)] leading-[1.06] tracking-tight font-normal text-white [text-shadow:_0_2px_16px_rgba(0,0,0,0.7)]">
                {t.heroH1}
              </h1>

              <p className="font-body-lg text-white/95 text-base sm:text-lg leading-[1.7] max-w-xl [text-shadow:_0_1px_12px_rgba(0,0,0,0.7)]">
                {t.heroDesc}
              </p>

              <p className="font-serif italic text-xl sm:text-[23px] leading-snug text-[#FDA377] max-w-xl [text-shadow:_0_2px_12px_rgba(0,0,0,0.75)]">
                {t.heroOriginLine}
              </p>

              <div className="space-y-3.5 pt-2">
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => jumpToDiagnostic()}
                    className="bg-[#8C4723] hover:bg-[#a6562b] border border-[#8C4723] hover:border-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold px-7 py-4 transition-all duration-300 text-center cursor-pointer rounded-none shadow-lg"
                  >
                    {t.ctaPrimary}
                  </button>
                  <button
                    type="button"
                    onClick={jumpToTechnicalCall}
                    className="border border-white/65 hover:bg-white hover:text-[#1c1c18] text-white font-navigation text-xs sm:text-[13px] tracking-[0.06em] font-medium px-6 py-4 transition-all duration-300 text-center cursor-pointer rounded-none"
                  >
                    {t.ctaSecondary}
                  </button>
                </div>

                <p className="font-body-md text-[13px] sm:text-sm text-white/85 leading-relaxed max-w-xl">
                  {t.ctaMicrocopy}
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN: EDITORIAL 4-STEP DIAGNOSTIC CARD */}
            <div id="express-quote" className="lg:col-span-6 w-full">
              <div
                id="quiz"
                className="bg-[#FCF9F3]/98 backdrop-blur-md text-[#1c1c18] border border-[#d9c2b6]/70 border-t-[3px] border-t-[#8C4723] shadow-2xl p-7 sm:p-9 text-left rounded-none"
              >
                {quizStep <= 4 && (
                  <div className="border-b border-[#1c1c18]/12 pb-5 mb-6">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="font-navigation text-[11px] uppercase tracking-[0.28em] text-primary font-semibold">
                        {t.quizEyebrow}
                      </span>
                      <span className="font-navigation text-xs tracking-[0.12em] text-[#53443a] font-semibold">
                        {t.quizStepBadge(quizStep)}
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-[26px] font-medium text-[#1c1c18] leading-snug">
                      {t.quizTitle}
                    </h2>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex-1 h-[2px] bg-[#1c1c18]/12 overflow-hidden">
                        <div
                          className="h-full bg-[#8C4723] transition-all duration-300"
                          style={{ width: `${(quizStep / 4) * 100}%` }}
                        />
                      </div>
                      {quizStep > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuizStep((s) => Math.max(1, s - 1))}
                          className="font-navigation text-xs font-semibold text-[#8C4723] hover:underline cursor-pointer shrink-0"
                        >
                          {t.backBtn}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 1 */}
                {quizStep === 1 && (
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl text-[#1c1c18] font-medium">{t.step1Title}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {t.step1Opts.map((opt, idx) => (
                        <button
                          key={opt.title}
                          type="button"
                          onClick={() => handleNextStep("profile", opt.title, 2)}
                          className="text-left p-5 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all duration-300 flex flex-col justify-between gap-2 group cursor-pointer rounded-none"
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-serif text-base text-[#8C4723] group-hover:text-[#ffdbc7]">
                              0{idx + 1}
                            </span>
                            <span className="material-symbols-outlined text-base text-[#8C4723] group-hover:text-white">
                              arrow_forward
                            </span>
                          </div>
                          <div>
                            <div className="font-serif text-xl font-medium text-[#1c1c18] group-hover:text-white leading-snug">
                              {opt.title}
                            </div>
                            <p className="font-body-md text-[14px] text-[#53443a] group-hover:text-white/90 mt-1 leading-snug">
                              {opt.desc}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                    <p className="font-body-md text-[13px] text-[#53443a] pt-1 flex items-center gap-2">
                      <span className="text-[#8C4723] font-semibold">✓</span>
                      <span>{t.quizNda}</span>
                    </p>
                  </div>
                )}

                {/* STEP 2 */}
                {quizStep === 2 && (
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl text-[#1c1c18] font-medium">{t.step2Title}</h3>
                    <div className="space-y-2.5">
                      {t.step2Opts.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleNextStep("solution", opt, 3)}
                          className="w-full text-left px-5 py-4 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all duration-300 flex items-center justify-between gap-3 group cursor-pointer rounded-none"
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="font-serif text-base text-[#8C4723] group-hover:text-[#ffdbc7] shrink-0">
                              0{idx + 1}
                            </span>
                            <span className="font-body-md text-[15px] text-[#1c1c18] group-hover:text-white leading-snug">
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

                {/* STEP 3 */}
                {quizStep === 3 && (
                  <div className="space-y-4">
                    <h3 className="font-serif text-xl text-[#1c1c18] font-medium">{t.step3Title}</h3>
                    <div className="space-y-2.5">
                      {t.step3Opts.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleNextStep("market", opt, 4)}
                          className="w-full text-left px-5 py-4 bg-white border border-[#1c1c18]/12 hover:border-[#8C4723] hover:bg-[#8C4723] transition-all duration-300 flex items-center justify-between gap-3 group cursor-pointer rounded-none"
                        >
                          <div className="flex items-center gap-3.5">
                            <span className="font-serif text-base text-[#8C4723] group-hover:text-[#ffdbc7] shrink-0">
                              0{idx + 1}
                            </span>
                            <span className="font-body-md text-[15px] text-[#1c1c18] group-hover:text-white leading-snug">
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

                {/* STEP 4: ROUTE PREVIEW + CONTACT */}
                {quizStep === 4 && (
                  <form onSubmit={handleQuizSubmit} className="space-y-4">
                    <div className="bg-[#F6F2EA] border-l-2 border-[#8C4723] px-4 py-3.5">
                      <div className="font-navigation text-[11px] uppercase tracking-[0.2em] font-semibold text-[#8C4723]">
                        {routeSummary.badge}
                      </div>
                      <p className="font-body-md text-[14px] text-[#1c1c18] mt-1 leading-relaxed">
                        {routeSummary.focus}
                      </p>
                    </div>

                    <h3 className="font-serif text-xl text-[#1c1c18] font-medium">{t.step4Title}</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        required
                        type="text"
                        value={contactForm.name}
                        onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder={t.fieldName}
                        className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-4 py-3 font-body-md text-[15px] text-[#1c1c18] rounded-none"
                      />
                      <input
                        type="text"
                        value={contactForm.company}
                        onChange={(e) => setContactForm((p) => ({ ...p, company: e.target.value }))}
                        placeholder={t.fieldCompany}
                        className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-4 py-3 font-body-md text-[15px] text-[#1c1c18] rounded-none"
                      />
                    </div>

                    <input
                      required
                      type="email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder={t.fieldEmail}
                      className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-4 py-3 font-body-md text-[15px] text-[#1c1c18] rounded-none"
                    />

                    <div className="grid grid-cols-12 gap-2.5">
                      <select
                        value={effectiveLada}
                        onChange={(e) => setContactForm((p) => ({ ...p, lada: e.target.value }))}
                        aria-label="Country code"
                        className="col-span-5 sm:col-span-4 bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-3 py-3 font-body-md text-sm text-[#1c1c18] rounded-none"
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
                        className="col-span-7 sm:col-span-8 bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-4 py-3 font-body-md text-[15px] text-[#1c1c18] rounded-none"
                      />
                    </div>

                    <input
                      type="text"
                      value={contactForm.volume}
                      onChange={(e) => setContactForm((p) => ({ ...p, volume: e.target.value }))}
                      placeholder={t.fieldVolume}
                      className="w-full bg-white border border-[#1c1c18]/15 focus:border-[#8C4723] focus:outline-none px-4 py-3 font-body-md text-[15px] text-[#1c1c18] rounded-none"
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
                      <div className="p-3 bg-red-50 border border-red-200 text-red-800 font-body-md text-sm">
                        {quizError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmittingQuiz}
                      className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold py-4 px-6 transition-all duration-300 disabled:opacity-50 cursor-pointer rounded-none"
                    >
                      {isSubmittingQuiz ? t.quizSubmitting : t.quizSubmitBtn}
                    </button>
                  </form>
                )}

                {/* STEP 5: POST-QUALIFICATION SUCCESS + OPTIONAL CAL.COM */}
                {quizStep === 5 && (
                  <div className="py-4 text-center space-y-5">
                    <span className="material-symbols-outlined text-4xl text-[#8C4723]">verified</span>
                    <h3 className="font-serif text-3xl font-medium text-[#1c1c18]">{t.quizSuccessTitle}</h3>
                    <p className="font-body-md text-[15px] text-[#53443a] leading-relaxed max-w-md mx-auto">
                      {t.quizSuccessDesc}
                    </p>

                    <div className="space-y-3 pt-2">
                      {showScheduler && (
                        <button
                          type="button"
                          onClick={() => setShowPostQuizCal((prev) => !prev)}
                          className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold py-4 px-5 transition-all cursor-pointer rounded-none"
                        >
                          {showPostQuizCal ? t.quizHideCalBtn : t.quizUnlockCalBtn}
                        </button>
                      )}

                      {showScheduler && showPostQuizCal && (
                        <div className="bg-white border border-[#1c1c18]/12 p-4 text-left space-y-2.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-body-md font-medium text-[#1c1c18]">
                              {isEs ? "Llamada técnica · 30 min" : "Technical Call · 30 min"}
                            </span>
                            <a
                              href="https://cal.com/internationalcasaloy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#8C4723] hover:underline font-body-md text-sm"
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
                        className="w-full inline-flex items-center justify-center gap-2 border border-[#1c1c18]/25 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold py-3.5 px-5 transition-all rounded-none"
                      >
                        <span>{t.quizWaFollowup}</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="font-navigation text-xs text-[#8C4723] underline underline-offset-4 cursor-pointer"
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
          §2. SIGNATURE CASA LOY TRUST BAR
          ===================================================================== */}
      <div className="bg-[#F6F2EA] border-y border-[#1c1c18]/10 py-5">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex flex-wrap justify-center items-center gap-y-2.5 gap-x-5 sm:gap-x-7 text-center">
            {t.trustItems.map((item, idx) => (
              <React.Fragment key={item}>
                {idx > 0 && (
                  <span className="text-[#8C4723] text-xs select-none hidden sm:inline">✦</span>
                )}
                <span
                  className={`font-navigation text-xs sm:text-[13px] tracking-[0.12em] ${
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
          §3. PRODUCTION MODELS — 3 EDITORIAL CARDS
          ===================================================================== */}
      <section id="modelos" className="py-20 md:py-28 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="max-w-3xl mb-12 md:mb-14 space-y-3">
              <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                {t.modelsEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(32px,3.6vw,48px)] font-normal text-[#1c1c18] leading-[1.12]">
                {t.modelsTitle}
              </h2>
              <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] leading-relaxed">
                {t.modelsSub}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-8">
            {t.models.map((model, idx) => (
              <Reveal key={model.num} delay={idx * 80} className="h-full">
                <div
                  className={`p-8 sm:p-9 bg-white flex flex-col justify-between h-full relative transition-all duration-500 hover:shadow-xl rounded-none ${
                    model.featured
                      ? "border-2 border-[#8C4723]"
                      : "border border-[#1c1c18]/12 hover:border-[#8C4723]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="font-serif text-3xl font-normal text-primary">{model.num}</span>
                      <span
                        className={`font-navigation text-[11px] tracking-[0.14em] px-3 py-1.5 font-semibold ${
                          model.featured
                            ? "bg-[#8C4723] text-white"
                            : "bg-[#F6F2EA] text-primary border border-[#1c1c18]/10"
                        }`}
                      >
                        {model.badge}
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl sm:text-[28px] font-medium text-[#1c1c18] mb-3 leading-snug">
                      {model.title}
                    </h3>
                    <p className="font-body-md text-[15px] sm:text-base text-[#53443a] leading-relaxed mb-6">
                      {model.idealFor}
                    </p>

                    <ul className="space-y-3.5 mb-8 border-t border-[#1c1c18]/10 pt-6">
                      {model.bullets.map((b, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-3 font-body-md text-[15px] text-[#1c1c18] leading-relaxed"
                        >
                          <span className="text-[#8C4723] text-xs mt-1.5 shrink-0">✦</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        jumpToDiagnostic({
                          profile: model.profileKey,
                          solution: model.solutionKey,
                          targetStep: 3
                        })
                      }
                      className={`w-full font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold py-4 px-5 transition-all duration-300 cursor-pointer rounded-none ${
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
                        className="block text-center font-body-md text-sm text-[#53443a] hover:text-[#8C4723] underline underline-offset-4 pt-1"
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
          §4. WHY CASA LOY — 6 EDITORIAL PILLARS (3×2 BALANCED GRID)
          ===================================================================== */}
      <section id="por-que-casa-loy" className="py-20 md:py-28 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="max-w-3xl mb-12 md:mb-14 space-y-3">
              <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                {t.whyEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(32px,3.6vw,48px)] font-normal text-[#1c1c18] leading-[1.12]">
                {t.whyTitle}
              </h2>
              <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] leading-relaxed">
                {t.whySub}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {t.risks.map((item, idx) => (
              <Reveal key={item.num} delay={idx * 60} className="h-full">
                <div className="p-7 sm:p-8 bg-white border border-[#1c1c18]/10 hover:border-[#8C4723]/45 hover:shadow-md transition-all duration-500 h-full flex flex-col justify-start rounded-none">
                  <span className="font-serif text-3xl font-normal text-primary block mb-3">
                    {item.num}
                  </span>
                  <h3 className="font-serif text-2xl font-medium text-[#1c1c18] mb-3 leading-snug">
                    {item.title}
                  </h3>
                  <p className="font-body-md text-[15px] text-[#53443a] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={180}>
            <div className="mt-12 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => jumpToDiagnostic()}
                className="bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold px-7 py-4 transition-all duration-300 cursor-pointer rounded-none"
              >
                {t.ctaPrimary}
              </button>
              <button
                type="button"
                onClick={jumpToTechnicalCall}
                className="border border-[#1c1c18]/25 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] font-navigation text-xs sm:text-[13px] tracking-[0.06em] font-semibold px-6 py-4 transition-all duration-300 cursor-pointer rounded-none"
              >
                {t.ctaSecondary}
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          §5. 7-PHASE METHODOLOGY (SPACIOUS READABLE EDITORIAL GRID)
          ===================================================================== */}
      <section id="proceso" className="py-20 md:py-28 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="max-w-3xl mb-12 md:mb-14 space-y-3">
              <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                {t.processEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(32px,3.6vw,48px)] font-normal text-[#1c1c18] leading-[1.12]">
                {t.processTitle}
              </h2>
              <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] leading-relaxed">
                {t.processSub}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.processSteps.map((step, idx) => {
              const isFinalPhase = idx === 6;
              return (
                <Reveal
                  key={step.num}
                  delay={idx * 50}
                  className={isFinalPhase ? "md:col-span-2 lg:col-span-3" : "h-full"}
                >
                  <div
                    className={`p-7 sm:p-8 border text-left transition-all duration-300 rounded-none h-full ${
                      isFinalPhase
                        ? "bg-[#F6F2EA] border-[#8C4723] flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                        : "bg-white border-[#1c1c18]/10 hover:border-[#8C4723]/45 flex flex-col justify-between"
                    }`}
                  >
                    <div className={isFinalPhase ? "space-y-2 max-w-2xl" : "space-y-3"}>
                      <span className="font-navigation text-xs text-[#8C4723] font-semibold tracking-[0.2em] block">
                        {step.num}
                      </span>
                      <h3 className="font-serif text-2xl font-medium text-[#1c1c18] leading-snug">
                        {step.title}
                      </h3>
                      <p className="font-body-md text-[15px] text-[#53443a] leading-relaxed">
                        {step.desc}
                      </p>
                    </div>

                    {isFinalPhase && (
                      <div className="shrink-0">
                        <button
                          type="button"
                          onClick={() => jumpToDiagnostic()}
                          className="bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold px-7 py-4 transition-all duration-300 cursor-pointer rounded-none whitespace-nowrap"
                        >
                          {t.processCta}
                        </button>
                      </div>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          §6. INSIDE CASA LOY — ALL 9 STATIONS CLEARLY NUMBERED (01–09)
          ===================================================================== */}
      <section id="infraestructura" className="py-20 md:py-28 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="space-y-3">
                <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                  {t.insideEyebrow}
                </span>
                <h2 className="font-serif text-[clamp(32px,3.6vw,48px)] font-normal text-[#1c1c18] leading-[1.12]">
                  {t.insideTitle}
                </h2>
              </div>
              <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] max-w-xl leading-relaxed">
                {t.insideSub}
              </p>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="relative w-full aspect-[16/10] sm:aspect-[2.25/1] max-h-[480px] overflow-hidden border border-[#1c1c18]/15 shadow-md bg-black mb-6">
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/32 to-transparent" />

                    {currentStation.images.length > 1 && (
                      <div className="absolute top-4 right-4 z-20 flex flex-wrap items-center gap-1.5 bg-black/65 backdrop-blur-md p-1.5 border border-white/20">
                        {currentStation.images.map((imgItem, imgIdx) => (
                          <button
                            key={imgIdx}
                            type="button"
                            onClick={() => setActiveStationImage(imgIdx)}
                            className={`px-3 py-1.5 font-navigation text-xs tracking-[0.06em] transition-all cursor-pointer ${
                              activeStationImage === imgIdx
                                ? "bg-[#8C4723] text-white font-semibold"
                                : "text-white/85 hover:text-white"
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
                          aria-label={isEs ? "Imagen anterior" : "Previous Image"}
                          className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 flex items-center justify-center bg-black/55 hover:bg-[#8C4723] text-white border border-white/25 cursor-pointer"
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
                          aria-label={isEs ? "Siguiente imagen" : "Next Image"}
                          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 flex items-center justify-center bg-black/55 hover:bg-[#8C4723] text-white border border-white/25 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-base">arrow_forward</span>
                        </button>
                      </>
                    )}

                    <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 z-10">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-navigation text-[11px] text-white uppercase tracking-[0.2em] bg-[#8C4723] px-3 py-1 font-semibold">
                            {currentImgObj.copperTag}
                          </span>
                          <span className="font-navigation text-xs text-white bg-white/15 backdrop-blur-md px-3 py-1 border border-white/25">
                            {currentImgObj.whiteTag}
                          </span>
                        </div>
                        <p className="font-body-md text-white/95 text-[15px] sm:text-base leading-relaxed">
                          {currentImgObj.desc}
                        </p>
                      </div>
                      <div className="hidden md:flex flex-col gap-1.5 items-end shrink-0">
                        {currentImgObj.specs.map((spec, sIdx) => (
                          <span
                            key={sIdx}
                            className="font-navigation text-xs text-white bg-white/15 backdrop-blur-md px-3 py-1 border border-white/25"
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

          {/* All 9 Station Buttons — Spacious & Legible */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {stations.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  setActiveStation(idx);
                  setActiveStationImage(0);
                }}
                className={`text-left px-4 py-3.5 border transition-all cursor-pointer rounded-none ${
                  activeStation === idx
                    ? "bg-[#8C4723] border-[#8C4723] text-white shadow-sm"
                    : "bg-white border-[#1c1c18]/12 hover:border-[#8C4723] text-[#1c1c18]"
                }`}
              >
                <span
                  className={`font-navigation text-[11px] font-semibold tracking-[0.15em] block mb-0.5 ${
                    activeStation === idx ? "text-[#ffdbc7]" : "text-[#8C4723]"
                  }`}
                >
                  {s.num}
                </span>
                <div className="font-serif text-lg font-medium leading-snug">{s.tag}</div>
              </button>
            ))}
          </div>

          <p className="font-serif italic text-lg sm:text-xl text-[#53443a] mt-7">
            {t.insideClosingNote}
          </p>

          {/* Discreet Technical Index in DOM for Search & AI (GEO) */}
          <details className="mt-5 text-left">
            <summary className="cursor-pointer font-navigation text-xs tracking-[0.14em] uppercase text-[#53443a] hover:text-[#8C4723] select-none font-semibold">
              {t.insideSummaryToggle}
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4 p-7 bg-white border border-[#1c1c18]/10">
              {stations.map((st) => (
                <div key={st.num} className="space-y-1">
                  <div className="font-serif text-lg font-medium text-[#1c1c18]">
                    {st.num}. {st.name}
                  </div>
                  <p className="font-body-md text-sm text-[#53443a] leading-relaxed">
                    {st.images.map((im) => `${im.label}: ${im.desc}`).join(" ")}
                  </p>
                </div>
              ))}
            </div>
          </details>
        </div>
      </section>

      {/* =====================================================================
          §7. CERTIFICATIONS & RESPONSIBLE PRODUCTION (2-COLUMN EDITORIAL)
          ===================================================================== */}
      <section id="certificaciones" className="py-20 md:py-28 bg-[#fcf9f3]">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="max-w-3xl mb-12 md:mb-14 space-y-3">
              <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                {t.sustEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(32px,3.6vw,48px)] font-normal text-[#1c1c18] leading-[1.12]">
                {t.sustTitle}
              </h2>
              <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] leading-relaxed">
                {t.sustSub}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Certifications Column */}
            <Reveal delay={60} className="h-full">
              <div className="bg-white border border-[#1c1c18]/12 p-8 sm:p-9 h-full flex flex-col justify-between space-y-6">
                <div className="space-y-6">
                  <div className="border-b border-[#1c1c18]/10 pb-4">
                    <span className="font-navigation text-[11px] uppercase tracking-[0.26em] text-primary font-semibold block mb-1.5">
                      {t.certColumnEyebrow}
                    </span>
                    <h3 className="font-serif text-2xl sm:text-[28px] font-medium text-[#1c1c18]">
                      {t.certColumnTitle}
                    </h3>
                  </div>

                  <div className="space-y-5">
                    {[
                      {
                        name: "NOM 1633 · CRT",
                        tag: isEs ? "Denominación de origen" : "Official Origin",
                        desc: isEs
                          ? "Destilería autorizada con inspección permanente del Consejo Regulador del Tequila; certificados de autenticidad y marbetes de exportación."
                          : "CRT-authorized distillery under continuous inspection, issuing certificates of authenticity and official export clearance."
                      },
                      {
                        name: "USDA Organic",
                        tag: isEs ? "Mercado de EE.UU." : "US Market",
                        desc: isEs
                          ? "Certificación orgánica para el mercado de EE.UU., avalando cultivo sin pesticidas sintéticos y trazabilidad total."
                          : "Organic certification for the US market, backed by synthetic-pesticide-free cultivation and end-to-end traceability."
                      },
                      {
                        name: isEs ? "Orgánico Unión Europea" : "EU Organic",
                        tag: isEs ? "27 países UE y Suiza" : "27 EU Nations & Switzerland",
                        desc: isEs
                          ? "Equivalencia orgánica para exportar a los 27 países de la UE y a Suiza."
                          : "Official European organic equivalence for direct export across all 27 EU member states and Switzerland."
                      },
                      {
                        name: "Kosher KMD",
                        tag: isEs ? "Canales especializados" : "Global Kosher Channels",
                        desc: isEs
                          ? "Auditoría de higiene, pureza de ingredientes y procesos sin contaminación cruzada."
                          : "Audited sanitation, ingredient purity, and cross-contamination-free production for global kosher markets."
                      }
                    ].map((cert) => (
                      <div
                        key={cert.name}
                        className="pb-5 border-b border-[#1c1c18]/10 last:border-b-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                          <h4 className="font-serif text-xl sm:text-2xl font-medium text-[#1c1c18]">
                            {cert.name}
                          </h4>
                          <span className="font-navigation text-xs text-[#8C4723] font-semibold">
                            {cert.tag}
                          </span>
                        </div>
                        <p className="font-body-md text-[15px] text-[#53443a] leading-relaxed">
                          {cert.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-5 border-t border-[#1c1c18]/10">
                  <p className="font-serif italic text-lg text-[#8C4723] leading-snug">
                    {t.certSellLine}
                  </p>
                </div>
              </div>
            </Reveal>

            {/* Responsible Production Column */}
            <Reveal delay={120} className="h-full">
              <div className="bg-white border border-[#1c1c18]/12 p-8 sm:p-9 h-full flex flex-col justify-between space-y-6">
                <div className="space-y-6">
                  <div className="border-b border-[#1c1c18]/10 pb-4">
                    <span className="font-navigation text-[11px] uppercase tracking-[0.26em] text-primary font-semibold block mb-1.5">
                      {t.sustColumnEyebrow}
                    </span>
                    <h3 className="font-serif text-2xl sm:text-[28px] font-medium text-[#1c1c18] leading-snug">
                      {t.sustColumnTitle}
                    </h3>
                  </div>

                  <div className="space-y-6">
                    {[
                      {
                        img: "/Paneles Solares.webp",
                        title: isEs ? "Energía solar" : "Solar Power",
                        desc: isEs
                          ? "Paneles fotovoltaicos en planta que reducen emisiones de CO₂."
                          : "On-site photovoltaic solar panels reducing CO₂ emissions across distillery operations."
                      },
                      {
                        img: "/Compostaje.webp",
                        title: isEs ? "Cero residuos orgánicos" : "Zero Organic Waste",
                        desc: isEs
                          ? "Vinazas y bagazo se convierten en composta que regresa a nuestros campos."
                          : "Vinazas and agave bagasse are turned into nutrient-rich compost returned to our estate fields."
                      },
                      {
                        img: "/Empleado Jimador Casa Loy Tequilera.webp",
                        title: isEs ? "Comercio justo" : "Fair Labor & Community",
                        desc: isEs
                          ? "Contratos formales, capacitación continua y apoyo a las familias jornaleras de Ayotlán."
                          : "Formal contracts, continuous training, and ongoing support for farming families in Ayotlán."
                      }
                    ].map((s) => (
                      <div key={s.title} className="flex items-start gap-5">
                        <img
                          src={s.img}
                          alt={s.title}
                          className="w-20 h-20 sm:w-24 sm:h-24 object-cover shrink-0 border border-[#1c1c18]/10"
                        />
                        <div className="space-y-1">
                          <h4 className="font-serif text-xl sm:text-2xl font-medium text-[#1c1c18]">
                            {s.title}
                          </h4>
                          <p className="font-body-md text-[15px] text-[#53443a] leading-relaxed">
                            {s.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-5 border-t border-[#1c1c18]/10 flex items-center justify-between">
                  <span className="font-navigation text-xs tracking-[0.14em] text-[#8C4723] font-semibold">
                    ✦ {isEs ? "Ayotlán, Los Altos de Jalisco" : "Ayotlán, Highlands of Jalisco"}
                  </span>
                  <span className="font-serif italic text-base text-[#53443a]">NOM 1633</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
          §8. DIRECT LEADERSHIP TEAM (WITH BOTH DECISION-POINT CTAS)
          ===================================================================== */}
      <section id="equipo" className="py-20 md:py-28 bg-[#F6F2EA] border-y border-[#1c1c18]/10">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="max-w-3xl mb-12 space-y-3">
              <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                {t.teamEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(32px,3.6vw,48px)] font-normal text-[#1c1c18] leading-[1.12]">
                {t.teamTitle}
              </h2>
              <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] leading-relaxed">
                {t.teamIntro}
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {[
              {
                name: "Luis Loy Bermudez",
                role: "Head of Private Labels & Bulk Tequila",
                region: isEs ? "EE.UU., Canadá y Global" : "US, Canada & Global",
                photo: "/luis-loy-bermudez.webp",
                email: "luisloyb@casaloy.com",
                vcardPath: "/contact/lelb"
              },
              {
                name: "Fernanda Quintana",
                role: "KAE of Private Labels, Bulk & Emerging Markets",
                region: isEs ? "México, LATAM y Europa" : "Mexico, LATAM & Europe",
                photo: "/fernanda-quintana.webp",
                email: "fquintana@casaloy.com",
                vcardPath: "/contact/mfqm"
              }
            ].map((exec, idx) => (
              <Reveal key={exec.email} delay={idx * 80} className="h-full">
                <div className="bg-white border border-[#1c1c18]/12 p-7 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 rounded-none h-full">
                  <img
                    src={exec.photo}
                    alt={exec.name}
                    className="w-28 h-28 object-cover object-top border border-[#1c1c18]/10 shrink-0"
                  />
                  <div className="flex-1 text-center sm:text-left space-y-2.5">
                    <div>
                      <span className="font-navigation text-[11px] uppercase tracking-[0.2em] text-[#8C4723] font-semibold block mb-1">
                        {exec.region}
                      </span>
                      <h3 className="font-serif text-2xl sm:text-[26px] font-medium text-[#1c1c18] leading-snug">
                        {exec.name}
                      </h3>
                      <p className="font-body-md text-[15px] text-[#53443a] mt-0.5">{exec.role}</p>
                    </div>
                    <div className="font-body-md text-sm text-[#53443a]">
                      <a
                        href={`mailto:${exec.email}`}
                        className="hover:text-[#8C4723] underline underline-offset-4"
                      >
                        {exec.email}
                      </a>
                    </div>
                    <div className="pt-2">
                      <Link
                        to={exec.vcardPath}
                        className="inline-flex items-center gap-1.5 font-navigation text-xs font-semibold text-primary hover:text-[#8C4723] underline underline-offset-4"
                      >
                        <span>{t.teamCardCta}</span>
                        <span>→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Both Decision-Point CTAs Next to Team Cards */}
          <Reveal delay={160}>
            <div className="mt-10 pt-8 border-t border-[#1c1c18]/10 space-y-3">
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4">
                <button
                  type="button"
                  onClick={() => jumpToDiagnostic()}
                  className="bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold px-7 py-4 transition-all duration-300 cursor-pointer rounded-none"
                >
                  {t.ctaPrimary}
                </button>
                <button
                  type="button"
                  onClick={jumpToTechnicalCall}
                  className="border border-[#1c1c18]/25 hover:border-[#8C4723] text-[#1c1c18] hover:text-[#8C4723] bg-white font-navigation text-xs sm:text-[13px] tracking-[0.06em] font-semibold px-6 py-4 transition-all duration-300 cursor-pointer rounded-none"
                >
                  {t.ctaSecondary}
                </button>
              </div>
              <p className="font-body-md text-sm text-[#53443a]">{t.ctaMicrocopy}</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          §9. DEDICATED 30-MIN TECHNICAL CALL BLOCK (BETWEEN TEAM & FAQS)
          ===================================================================== */}
      {showScheduler && (
        <section id="llamada-tecnica" className="py-20 md:py-28 bg-[#fcf9f3]">
          <div className="max-w-4xl mx-auto px-6 sm:px-8 text-left">
            <Reveal>
              <div className="bg-white border border-[#1c1c18]/12 border-t-[3px] border-t-[#8C4723] p-8 sm:p-12 shadow-sm space-y-6">
                <div className="space-y-3">
                  <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                    {t.callEyebrow}
                  </span>
                  <h2 className="font-serif text-[clamp(30px,3.4vw,44px)] font-normal text-[#1c1c18] leading-[1.12]">
                    {t.callTitle}
                  </h2>
                  <p className="font-body-lg text-base sm:text-[17px] text-[#53443a] leading-relaxed max-w-3xl">
                    {t.callDesc}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCallEmbed((prev) => !prev)}
                    className="bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold px-8 py-4 transition-all duration-300 cursor-pointer rounded-none"
                  >
                    {showCallEmbed ? t.callBtnHide : t.callBtn}
                  </button>
                  <a
                    href="https://cal.com/internationalcasaloy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-body-md text-sm text-[#53443a] hover:text-[#8C4723] underline underline-offset-4"
                  >
                    {t.callExternalLink}
                  </a>
                </div>

                <p className="font-body-md text-sm text-[#53443a] flex items-center gap-2">
                  <span className="text-[#8C4723] font-semibold">✓</span>
                  <span>{t.callMicrocopy}</span>
                </p>

                {showCallEmbed && (
                  <div className="pt-6 border-t border-[#1c1c18]/10">
                    <div id="cal-inline-section-v4" className="w-full h-[520px] sm:h-[560px]" />
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* =====================================================================
          §10. B2B FAQS (SPACIOUS HAIRLINE ACCORDION · FULL DOM FOR SEO)
          ===================================================================== */}
      <section id="faqs-b2b" className="py-20 md:py-28 bg-[#F6F2EA] border-t border-[#1c1c18]/10">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 text-left">
          <Reveal>
            <div className="mb-10 space-y-3">
              <span className="font-navigation text-[11px] sm:text-xs text-primary uppercase tracking-[0.3em] font-semibold block">
                {t.faqEyebrow}
              </span>
              <h2 className="font-serif text-[clamp(32px,3.6vw,46px)] font-normal text-[#1c1c18] leading-[1.12]">
                {t.faqTitle}
              </h2>
            </div>
          </Reveal>

          <div className="flex flex-wrap gap-2.5 mb-8 border-b border-[#1c1c18]/12 pb-4" role="tablist">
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
                className={`font-navigation text-xs sm:text-[13px] tracking-[0.06em] px-5 py-2.5 transition-all cursor-pointer rounded-none ${
                  activeFaqTab === tab.key
                    ? "bg-[#8C4723] text-white font-semibold"
                    : "bg-white border border-[#1c1c18]/12 text-[#53443a] hover:border-[#8C4723] hover:text-[#1c1c18]"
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
                  <div key={itemKey} className="border-b border-[#1c1c18]/12 py-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqKey(isOpen ? "" : itemKey)}
                      className="w-full flex items-center justify-between text-left font-serif text-xl sm:text-2xl font-normal text-[#1c1c18] hover:text-primary transition-colors cursor-pointer"
                    >
                      <span className="pr-6 leading-snug">{item.q}</span>
                      <span className="text-primary text-2xl font-light shrink-0">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    <div
                      className={
                        isOpen
                          ? "font-body-md text-[15px] sm:text-base text-[#53443a] leading-relaxed mt-3.5 pr-6"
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
          §11. EDITORIAL CLOSING CTA + CLEAN MOBILE STICKY BAR
          ===================================================================== */}
      <section className="py-20 md:py-28 bg-[#1C1A19] text-white border-t border-[#8C4723]/35">
        <div className="max-w-4xl mx-auto px-6 sm:px-8 text-center space-y-6">
          <span className="font-navigation text-[11px] sm:text-xs uppercase tracking-[0.3em] text-[#FDA377] font-semibold block">
            {t.finalCtaEyebrow}
          </span>
          <h2 className="font-serif text-[clamp(32px,4vw,52px)] font-normal leading-tight text-white">
            {t.finalCtaTitle}
          </h2>
          <p className="font-body-lg text-base sm:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed">
            {t.finalCtaDesc}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => jumpToDiagnostic()}
              className="bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs sm:text-[13px] tracking-[0.08em] font-semibold px-8 py-4 transition-all cursor-pointer rounded-none"
            >
              {t.ctaPrimary}
            </button>
            <button
              type="button"
              onClick={jumpToTechnicalCall}
              className="border border-white/55 hover:bg-white hover:text-[#1c1c18] text-white font-navigation text-xs sm:text-[13px] tracking-[0.06em] font-medium px-7 py-4 transition-all cursor-pointer rounded-none"
            >
              {t.ctaSecondary}
            </button>
          </div>

          <p className="font-body-md text-sm text-white/75 pt-1">{t.ctaMicrocopy}</p>
        </div>
      </section>

      {/* Mobile Sticky Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#1C1A19]/95 backdrop-blur-md border-t border-white/15 px-4 py-3 shadow-2xl">
        <button
          type="button"
          onClick={() => jumpToDiagnostic()}
          className="w-full bg-[#8C4723] hover:bg-[#a6562b] text-white font-navigation text-xs tracking-[0.08em] font-semibold py-3.5 text-center cursor-pointer rounded-none"
        >
          {t.stickyBtn}
        </button>
      </div>
    </div>
  );
}
