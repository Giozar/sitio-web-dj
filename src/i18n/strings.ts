import { site } from '../config/site';

export type Lang = 'es' | 'en';

const year = new Date().getFullYear();

export const strings = {
  es: {
    /* SEO */
    seo: {
      title: `${site.name} | Sonido, Iluminación y Producción de Eventos`,
      description: 'Sonido profesional, DJ, iluminación, video, pantallas y efectos especiales para quinceañeras, bodas, celebraciones privadas y eventos corporativos.',
      ogTitle: `${site.name} — Tu evento comienza aquí`,
    },

    /* Navbar */
    nav: {
      brand: site.name,
      services: 'Servicios',
      about: 'Nosotros',
      packages: 'Paquetes',
      contact: 'Contacto',
      cta: 'Solicitar cotización',
      menuOpen: 'Abrir menú',
      menuClose: 'Cerrar menú',
    },

    /* Cinematic intro scenes */
    scene: {
      s1: {
        tagline: 'Tu evento comienza aquí.',
        sub: 'Desplázate para entrar',
        skip: 'Saltar la intro',
      },
      s2: {
        headline: 'Bienvenido al evento de tus sueños.',
        sub: 'Donde cada luz, cada sonido y cada momento cobran vida.',
      },
      s3: {
        headline: 'Momentos espontáneos.',
        sub: 'La banda sonora perfecta para celebrar a tu manera, con quienes más importan.',
        tag: 'Celebración privada',
      },
      s4: {
        headline: 'Una noche que recordarás para siempre.',
        sub: 'Creamos el ambiente perfecto para una quinceañera única e irrepetible.',
        tag: 'Quinceañeras',
      },
      s5: {
        headline: 'El inicio de una historia inolvidable.',
        sub: 'Sonido, iluminación y emoción para cada paso de su nuevo camino juntos.',
        tag: 'Bodas',
      },
      s6: {
        headline: 'Porque los grandes equipos merecen celebrar.',
        sub: 'Producción audiovisual y entretenimiento para eventos corporativos que conectan, reconocen e inspiran.',
        tag: 'Eventos empresariales',
      },
      s7: {
        headline: 'Hacemos que tu evento suene, luzca y se sienta inolvidable.',
        ctaPrimary: 'Solicitar cotización',
        ctaSecondary: 'Explorar servicios',
      },
    },

    /* Services */
    services: {
      sectionLabel: 'Lo que ofrecemos',
      title: 'Todo lo que tu evento necesita.',
      soundOn: 'Apagar sonido',
      soundOff: 'Activar sonido',
      soundHint: 'Cada giro de la mezcladora tiene su propio efecto de sonido.',
      counterLabel: 'Servicio',
      items: [
        { title: 'Sonido profesional y DJ', desc: 'Equipos de alta fidelidad y DJs con experiencia para mantener la energía en el nivel exacto que tu evento merece.' },
        { title: 'Iluminación ambiental', desc: 'Diseño de luz que transforma cualquier espacio en una atmósfera única, elegante y memorable.' },
        { title: 'Iluminación de pista', desc: 'Movimiento, color y ritmo sincronizados con la música para que la pista cobre vida.' },
        { title: 'Pantallas LED y video', desc: 'Contenido visual impactante, transmisiones en vivo y personalización visual para tu evento.' },
        { title: 'Efectos especiales', desc: 'Espumas, niebla fría, burbujas, confeti y más para crear momentos que sorprenden.' },
        { title: 'Diseño de ambiente', desc: 'Concepto visual integral: cada detalle del espacio diseñado para contar la historia de tu celebración.' },
        { title: 'Producción técnica completa', desc: 'Coordinación de todo el equipo técnico desde la instalación hasta el cierre del evento.' },
      ],
    },

    /* About */
    about: {
      sectionLabel: 'Quiénes somos',
      title: 'No producimos eventos. Creamos experiencias.',
      channelLabel: 'CH',
      desc: `En ${site.name} combinamos tecnología, música, iluminación y creatividad para transformar cada celebración en una experiencia memorable. Adaptamos cada producción a la personalidad, el estilo y las necesidades de cada cliente.`,
      stats: [
        // max = full scale of the EQ bar: the bar fills value / max (e.g. 50 / 60 = 83%)
        { value: 50, suffix: '+', label: 'Eventos producidos', max: 60 },
        { value: 40, suffix: 'min', label: 'Dron para grabar', max: 45 },
        { value: 98, suffix: '%', label: 'Clientes satisfechos', max: 100 },
        { value: 7, suffix: '', label: 'Servicios disponibles', max: 7 },
      ],
    },

    /* Packages */
    packages: {
      sectionLabel: 'Nuestros paquetes',
      title: 'Una experiencia para cada celebración.',
      recommended: 'Más popular',
      volumeLabel: 'Vol.',
      includesLabel: 'Incluye',
      openLabel: 'Abrir paquete',
      closeLabel: 'Cerrar',
      prevLabel: 'Paquete anterior',
      nextLabel: 'Paquete siguiente',
      hint: 'Toca la caja para abrirla. Desliza o sigue bajando para cambiar de paquete.',
      openHintClick: 'Clic para ver el contenido',
      openHintTap: 'Toca para ver el contenido',
      interestMessage: 'Hola, me interesa el paquete {name}.',
      items: [
        {
          name: 'Esencial',
          tagline: 'Todo lo que necesitas para empezar.',
          features: [
            'Sistema de sonido profesional',
            'Servicio de DJ',
            'Iluminación básica',
            'Soporte técnico',
          ],
          cta: 'Solicitar información',
          recommended: false,
        },
        {
          name: 'Experiencia',
          tagline: 'La combinación perfecta para una noche increíble.',
          features: [
            'Sistema de sonido profesional',
            'Servicio de DJ',
            'Iluminación ambiental',
            'Iluminación de pista',
            'Efectos especiales',
            'Pantalla para contenido visual',
          ],
          cta: 'Solicitar cotización',
          recommended: true,
        },
        {
          name: 'Evento Inolvidable',
          tagline: 'Producción completa para el evento de tu vida.',
          features: [
            'Producción completa del evento',
            'Sonido, iluminación y video',
            'Pantallas LED',
            'Efectos especiales premium',
            'Diseño de ambiente personalizado',
            'Coordinación técnica todo el evento',
          ],
          cta: 'Planificar mi evento',
          recommended: false,
        },
      ],
    },

    /* Contact */
    contact: {
      sectionLabel: 'Hablemos',
      title: 'Platiquemos sobre tu próximo evento.',
      whatsapp: 'Escríbenos por WhatsApp',
      form: {
        name: 'Nombre completo',
        phone: 'Teléfono',
        email: 'Correo electrónico',
        eventType: 'Tipo de evento',
        eventTypeOptions: ['Quinceañera', 'Boda', 'Fiesta privada', 'Graduación', 'Evento corporativo', 'Otro'],
        date: 'Fecha aproximada',
        guests: 'Número aproximado de invitados',
        message: 'Cuéntanos sobre tu evento',
        submit: 'Solicitar información',
        success: '¡Gracias! Nos pondremos en contacto contigo pronto.',
        error: 'Ocurrió un error. Por favor intenta de nuevo.',
        required: 'Campo obligatorio',
        invalidEmail: 'Ingresa un correo electrónico válido',
        invalidPhone: 'Ingresa un número de teléfono válido',
      },
    },

    /* Footer */
    footer: {
      brand: site.name,
      tagline: 'Hacemos que tu evento suene, luzca y se sienta inolvidable.',
      nav: ['Servicios', 'Nosotros', 'Paquetes', 'Contacto'],
      copyright: `© ${year} ${site.name}. Todos los derechos reservados.`,
      socialLabel: 'Síguenos',
      developedBy: 'Sitio desarrollado por',
    },
  },

  en: {
    seo: {
      title: `${site.name} | Sound, Lighting and Event Production`,
      description: 'Professional sound, DJ, lighting, video, screens and special effects for quinceañeras, weddings, private celebrations and corporate events.',
      ogTitle: `${site.name} — Your event starts here`,
    },
    nav: {
      brand: site.name,
      services: 'Services',
      about: 'About',
      packages: 'Packages',
      contact: 'Contact',
      cta: 'Request a quote',
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
    },
    scene: {
      s1: { tagline: 'Your event begins here.', sub: 'Scroll to enter', skip: 'Skip the intro' },
      s2: { headline: 'Welcome to the event of your dreams.', sub: 'Where every light, every sound, and every moment comes alive.' },
      s3: { headline: 'Spontaneous moments.', sub: 'The perfect soundtrack to celebrate your way, with the people who matter most.', tag: 'Private celebration' },
      s4: { headline: 'A night you will remember forever.', sub: 'We create the perfect atmosphere for a quinceañera celebration that feels completely unique.', tag: 'Quinceañeras' },
      s5: { headline: 'The beginning of an unforgettable story.', sub: 'Sound, lighting, and emotion for every step of your new journey together.', tag: 'Weddings' },
      s6: { headline: 'Because great teams deserve to celebrate.', sub: 'Audiovisual production and entertainment for corporate events that connect, recognize, and inspire.', tag: 'Corporate events' },
      s7: { headline: 'We make your event sound, look, and feel unforgettable.', ctaPrimary: 'Request a quote', ctaSecondary: 'Explore our services' },
    },
    services: {
      sectionLabel: 'What we offer',
      title: 'Everything your event needs.',
      soundOn: 'Turn sound off',
      soundOff: 'Turn sound on',
      soundHint: 'Every turn of the mixer has its own sound effect.',
      counterLabel: 'Service',
      items: [
        { title: 'Professional sound & DJ', desc: 'High-fidelity equipment and experienced DJs to keep the energy at exactly the right level.' },
        { title: 'Ambient lighting', desc: 'Light design that transforms any space into a unique, elegant and memorable atmosphere.' },
        { title: 'Dance-floor lighting', desc: 'Movement, color and rhythm synchronized with the music to bring the dance floor to life.' },
        { title: 'LED screens & video', desc: 'Impactful visual content, live streams and visual personalization for your event.' },
        { title: 'Special effects', desc: 'Foam, cold fog, bubbles, confetti and more to create surprising moments.' },
        { title: 'Atmosphere design', desc: 'Comprehensive visual concept: every detail of the space designed to tell the story of your celebration.' },
        { title: 'Full technical production', desc: 'Coordination of all technical equipment from setup to event close.' },
      ],
    },
    about: {
      sectionLabel: 'Who we are',
      title: 'We don\'t produce events. We create experiences.',
      channelLabel: 'CH',
      desc: `At ${site.name} we combine technology, music, lighting and creativity to transform every celebration into an unforgettable experience. We adapt every production to the personality, style and needs of each client.`,
      stats: [
        { value: 500, suffix: '+', label: 'Events produced', max: 600 },
        { value: 10, suffix: '+', label: 'Years of experience', max: 12 },
        { value: 98, suffix: '%', label: 'Satisfied clients', max: 100 },
        { value: 7, suffix: '', label: 'Available services', max: 7 },
      ],
    },
    packages: {
      sectionLabel: 'Our packages',
      title: 'An experience for every celebration.',
      recommended: 'Most popular',
      volumeLabel: 'Vol.',
      includesLabel: 'Includes',
      openLabel: 'Open package',
      closeLabel: 'Close',
      prevLabel: 'Previous package',
      nextLabel: 'Next package',
      hint: 'Tap the case to open it. Swipe or keep scrolling to switch packages.',
      openHintClick: 'Click to see what\'s inside',
      openHintTap: 'Tap to see what\'s inside',
      interestMessage: 'Hi, I am interested in the {name} package.',
      items: [
        { name: 'Essential', tagline: 'Everything you need to get started.', features: ['Professional sound system', 'DJ service', 'Basic lighting', 'Technical support'], cta: 'Request info', recommended: false },
        { name: 'Experience', tagline: 'The perfect combination for an incredible night.', features: ['Professional sound system', 'DJ service', 'Ambient lighting', 'Dance-floor lighting', 'Special effects', 'Screen for visual content'], cta: 'Request a quote', recommended: true },
        { name: 'Unforgettable Event', tagline: 'Complete production for the event of your life.', features: ['Complete event production', 'Sound, lighting & video', 'LED screens', 'Premium special effects', 'Personalized atmosphere design', 'Full-event technical coordination'], cta: 'Plan my event', recommended: false },
      ],
    },
    contact: {
      sectionLabel: 'Let\'s talk',
      title: 'Let\'s talk about your next event.',
      whatsapp: 'Message us on WhatsApp',
      form: {
        name: 'Full name', phone: 'Phone number', email: 'Email address', eventType: 'Event type',
        eventTypeOptions: ['Quinceañera', 'Wedding', 'Private party', 'Graduation', 'Corporate event', 'Other'],
        date: 'Approximate date', guests: 'Approximate number of guests', message: 'Tell us about your event',
        submit: 'Request information', success: 'Thank you! We will be in touch soon.', error: 'An error occurred. Please try again.',
        required: 'Required field', invalidEmail: 'Enter a valid email', invalidPhone: 'Enter a valid phone number',
      },
    },
    footer: {
      brand: site.name,
      tagline: 'We make your event sound, look, and feel unforgettable.',
      nav: ['Services', 'About', 'Packages', 'Contact'],
      copyright: `© ${year} ${site.name}. All rights reserved.`,
      socialLabel: 'Follow us',
      developedBy: 'Website by',
    },
  },
} as const;

export type Strings = typeof strings.es;

export function getStrings(lang: Lang = 'es') {
  return strings[lang];
}
