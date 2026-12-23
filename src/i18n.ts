export type LanguageCode = 'fr' | 'en' | 'es' | 'de' | 'pt' | 'ja';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'fr', nativeName: 'Français', englishName: 'French' },
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese' },
];

export interface Translations {
  brand: string;
  nav: {
    workspace: string;
    research: string;
    search: string;
    maps: string;
    video: string;
    github: string;
    generator: string;
    settings: string;
  };
  actions: {
    newFile: string;
    create: string;
    cancel: string;
    run: string;
    copy: string;
    copied: string;
    download: string;
    send: string;
    clear: string;
    saveToWorkspace: string;
    resetDefaults: string;
    useLocation: string;
    locating: string;
  };
  sidebar: {
    files: string;
    quickActions: string;
    refactor: string;
    findBugs: string;
    docstrings: string;
    addTests: string;
    terminal: string;
  };
  chat: {
    title: string;
    placeholder: string;
    thinking: string;
    welcome: string;
    webSearchToggle: string;
    sources: string;
    errorPrefix: string;
  };
  generator: {
    title: string;
    subtitle: string;
    promptLabel: string;
    promptPlaceholder: string;
    button: string;
    startersTitle: string;
    starters: string[];
  };
  research: {
    title: string;
    subtitle: string;
    placeholder: string;
    startButton: string;
    running: string;
    progressTitle: string;
    queriesTitle: string;
    thoughtsTitle: string;
    reportTitle: string;
    sourcesTitle: string;
    visualizationLabel: string;
    saveReport: string;
    emptyHint: string;
    paidNotice: string;
    starters: string[];
  };
  search: {
    title: string;
    subtitle: string;
    placeholder: string;
    button: string;
    searching: string;
    answerTitle: string;
    sourcesTitle: string;
    queriesTitle: string;
    emptyHint: string;
    starters: string[];
  };
  maps: {
    title: string;
    subtitle: string;
    placeholder: string;
    button: string;
    searching: string;
    placesTitle: string;
    answerTitle: string;
    openInMaps: string;
    reviewsLabel: string;
    locationReady: string;
    locationUnavailable: string;
    emptyHint: string;
    starters: string[];
  };
  video: {
    title: string;
    subtitle: string;
    promptLabel: string;
    placeholder: string;
    aspectRatioLabel: string;
    landscape: string;
    portrait: string;
    durationLabel: string;
    resolutionLabel: string;
    generateButton: string;
    generating: string;
    downloadVideo: string;
    emptyHint: string;
    paidNotice: string;
    starters: string[];
  };
  settings: {
    title: string;
    subtitle: string;
    languageSection: string;
    languageDescription: string;
    appearanceSection: string;
    themeLabel: string;
    themeDark: string;
    themeLight: string;
    editorSection: string;
    fontSizeLabel: string;
    wordWrapLabel: string;
    tabSizeLabel: string;
    aiSection: string;
    defaultSearchGroundingLabel: string;
    defaultSearchGroundingDesc: string;
    savedNotice: string;
  };
  modal: {
    newFileTitle: string;
    newFileDesc: string;
    placeholder: string;
  };
  editor: {
    lines: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  fr: {
    brand: 'CodeFlow',
    nav: {
      workspace: 'Éditeur',
      research: 'Recherche',
      search: 'Web',
      maps: 'Cartes',
      video: 'Vidéo',
      github: 'GitHub',
      generator: 'Générateur',
      settings: 'Réglages',
    },
    actions: {
      newFile: 'Nouveau fichier',
      create: 'Créer',
      cancel: 'Annuler',
      run: 'Exécuter',
      copy: 'Copier',
      copied: 'Copié',
      download: 'Télécharger',
      send: 'Envoyer',
      clear: 'Effacer',
      saveToWorkspace: 'Enregistrer dans le projet',
      resetDefaults: 'Réinitialiser',
      useLocation: 'Utiliser ma position',
      locating: 'Localisation...',
    },
    sidebar: {
      files: 'Fichiers du projet',
      quickActions: 'Actions rapides',
      refactor: 'Refactoriser',
      findBugs: 'Corriger bugs',
      docstrings: 'Documentation',
      addTests: 'Tests unitaires',
      terminal: 'Journal d’exécution',
    },
    chat: {
      title: 'Assistant de code',
      placeholder: 'Posez une question sur ce fichier...',
      thinking: 'Réflexion en cours...',
      welcome: 'Bonjour. Je suis CodeFlow, votre assistant de programmation. Je peux expliquer, corriger, refactoriser et générer du code dans votre langue.',
      webSearchToggle: 'Recherche Web',
      sources: 'Sources',
      errorPrefix: 'Erreur',
    },
    generator: {
      title: 'Générateur de projet',
      subtitle: 'Décrivez un module ou une application complète pour créer automatiquement tous les fichiers dans l’éditeur.',
      promptLabel: 'Description du projet',
      promptPlaceholder: 'Ex. : Crée une application React de prise de notes Markdown avec filtres et sauvegarde locale...',
      button: 'Générer le projet',
      startersTitle: 'Exemples rapides',
      starters: [
        'Tableau Kanban en React avec filtres par statut et persistance locale',
        'API REST Express complète avec validation et gestion d’erreurs',
        'Calculateur de prix interactif en React et Tailwind CSS',
        'Utilitaires TypeScript de formatage de dates, devises et validation',
      ],
    },
    research: {
      title: 'Recherche approfondie',
      subtitle: 'Lancez une enquête web autonome multi-étapes avec progression en direct et rapport structuré avec sources citées.',
      placeholder: 'Ex. : Compare les frameworks web React, Svelte et SolidJS en 2026 (performances, écosystème, cas d’usage)...',
      startButton: 'Lancer la recherche',
      running: 'Recherche en cours...',
      progressTitle: 'Progression en direct',
      queriesTitle: 'Requêtes exécutées',
      thoughtsTitle: 'Étapes d’analyse',
      reportTitle: 'Rapport final',
      sourcesTitle: 'Sources citées',
      visualizationLabel: 'Inclure des visualisations si pertinent',
      saveReport: 'Enregistrer en Markdown',
      emptyHint: 'Saisissez un sujet technique pour lancer une analyse approfondie avec citations vérifiables.',
      paidNotice: 'Cet agent autonome nécessite une clé API payante configurée dans Settings > Secrets.',
      starters: [
        'Comparatif détaillé des bases vectorielles open-source en 2026',
        'Architecture recommandée pour une application web collaborative temps réel',
        'Bonnes pratiques de sécurité pour les API Node.js et Express',
      ],
    },
    search: {
      title: 'Recherche Web en direct',
      subtitle: 'Interrogez le web à jour via Google Search pour obtenir des réponses documentées et vérifiables.',
      placeholder: 'Ex. : Quelles sont les nouveautés de TypeScript et React les plus récentes ?',
      button: 'Rechercher',
      searching: 'Recherche sur le web...',
      answerTitle: 'Synthèse',
      sourcesTitle: 'Sources web',
      queriesTitle: 'Recherches utilisées',
      emptyHint: 'Posez une question technique ou d’actualité pour obtenir une réponse ancrée dans Google Search.',
      starters: [
        'Dernières fonctionnalités stables de React 19',
        'Tendances des outils de build JavaScript et Vite',
        'Bonnes pratiques WCAG AA pour le contraste et la navigation clavier',
      ],
    },
    maps: {
      title: 'Exploration Google Maps',
      subtitle: 'Trouvez des espaces de coworking, campus tech, cafés calmes pour coder ou lieux de conférences grâce aux données Google Maps en temps réel.',
      placeholder: 'Ex. : Espaces de coworking calmes avec bon Wi-Fi à Paris',
      button: 'Explorer',
      searching: 'Recherche sur Google Maps...',
      placesTitle: 'Lieux trouvés',
      answerTitle: 'Recommandations',
      openInMaps: 'Ouvrir dans Google Maps',
      reviewsLabel: 'Extraits d’avis',
      locationReady: 'Position active',
      locationUnavailable: 'Position non partagée',
      emptyHint: 'Recherchez des lieux tech, cafés développeurs ou espaces de travail dans n’importe quelle ville.',
      starters: [
        'Cafés calmes avec Wi-Fi et prises électriques à Lyon',
        'Espaces de coworking pour développeurs à Paris',
        'Quartiers et campus tech à Montréal',
      ],
    },
    video: {
      title: 'Génération vidéo depuis texte',
      subtitle: 'Créez des séquences vidéo haute qualité au format paysage (16:9) ou portrait (9:16) à partir d’une description.',
      promptLabel: 'Description de la scène',
      placeholder: 'Ex. : Plan cinématographique d’un bureau de développeur minimaliste au lever du soleil, lumière naturelle douce, mouvement lent de caméra...',
      aspectRatioLabel: 'Format',
      landscape: 'Paysage (16:9)',
      portrait: 'Portrait (9:16)',
      durationLabel: 'Durée',
      resolutionLabel: 'Résolution',
      generateButton: 'Générer la vidéo',
      generating: 'Génération vidéo en cours (cela peut prendre 1 à 2 minutes)...',
      downloadVideo: 'Télécharger la vidéo',
      emptyHint: 'Décrivez la vidéo souhaitée, choisissez le format 16:9 ou 9:16 et lancez la création.',
      paidNotice: 'La génération vidéo (gemini-omni-1.2-flash) nécessite une clé API payante configurée dans Settings > Secrets.',
      starters: [
        'Présentation épurée d’une interface de code sombre sur un écran large, travelling lent',
        'Studio d’architecture moderne éclairé par le soleil du matin, ambiance calme',
        'Animation verticale abstraite de lignes géométriques bleues et grises sur fond sombre',
      ],
    },
    settings: {
      title: 'Réglages',
      subtitle: 'Personnalisez la langue de l’interface, les réponses de l’IA, le thème visuel et les préférences de l’éditeur.',
      languageSection: 'Langue',
      languageDescription: 'Modifie immédiatement la langue de toute l’interface et celle des réponses de l’assistant IA.',
      appearanceSection: 'Apparence',
      themeLabel: 'Thème de l’interface',
      themeDark: 'Sombre',
      themeLight: 'Clair',
      editorSection: 'Éditeur de code',
      fontSizeLabel: 'Taille de police',
      wordWrapLabel: 'Retour à la ligne automatique',
      tabSizeLabel: 'Taille de tabulation',
      aiSection: 'Assistant IA',
      defaultSearchGroundingLabel: 'Activer Google Search dans le chat par défaut',
      defaultSearchGroundingDesc: 'Ajoute automatiquement des sources web à jour dans les réponses de l’éditeur.',
      savedNotice: 'Préférences enregistrées automatiquement sur cet appareil.',
    },
    modal: {
      newFileTitle: 'Créer un fichier',
      newFileDesc: 'Entrez le nom du fichier avec son extension (ex. : component.tsx, api.ts, styles.css).',
      placeholder: 'nouveau-fichier.ts',
    },
    editor: {
      lines: 'lignes',
    },
  },
  en: {
    brand: 'CodeFlow',
    nav: {
      workspace: 'Workspace',
      research: 'Research',
      search: 'Search',
      maps: 'Maps',
      video: 'Video',
      github: 'GitHub',
      generator: 'Generator',
      settings: 'Settings',
    },
    actions: {
      newFile: 'New File',
      create: 'Create',
      cancel: 'Cancel',
      run: 'Run',
      copy: 'Copy',
      copied: 'Copied',
      download: 'Download',
      send: 'Send',
      clear: 'Clear',
      saveToWorkspace: 'Save to Workspace',
      resetDefaults: 'Reset Defaults',
      useLocation: 'Use My Location',
      locating: 'Locating...',
    },
    sidebar: {
      files: 'Project Files',
      quickActions: 'Quick Actions',
      refactor: 'Refactor',
      findBugs: 'Fix Bugs',
      docstrings: 'Add Docs',
      addTests: 'Unit Tests',
      terminal: 'Execution Log',
    },
    chat: {
      title: 'Coding Assistant',
      placeholder: 'Ask about this file...',
      thinking: 'Thinking...',
      welcome: 'Hello. I am CodeFlow, your coding assistant. I can explain, fix, refactor, and generate code in your selected language.',
      webSearchToggle: 'Web Search',
      sources: 'Sources',
      errorPrefix: 'Error',
    },
    generator: {
      title: 'Project Generator',
      subtitle: 'Describe a module or complete app to generate all files straight into your editor.',
      promptLabel: 'Project Description',
      promptPlaceholder: 'e.g., Build a React Markdown notes app with tag filtering and local storage persistence...',
      button: 'Generate Project',
      startersTitle: 'Quick Starters',
      starters: [
        'Kanban task board in React with status filtering and local persistence',
        'Express REST API with validation and structured error handling',
        'Interactive pricing calculator built with React and Tailwind CSS',
        'TypeScript utilities for currency, date formatting, and validation',
      ],
    },
    research: {
      title: 'Deep Research',
      subtitle: 'Run autonomous multi-step web research with live progress tracking and cited findings.',
      placeholder: 'e.g., Compare React, Svelte, and SolidJS in 2026 across performance, ecosystem, and production readiness...',
      startButton: 'Start Research',
      running: 'Researching...',
      progressTitle: 'Live Progress',
      queriesTitle: 'Executed Queries',
      thoughtsTitle: 'Analysis Steps',
      reportTitle: 'Final Report',
      sourcesTitle: 'Cited Sources',
      visualizationLabel: 'Include visualizations when helpful',
      saveReport: 'Save as Markdown',
      emptyHint: 'Enter a technical topic to run autonomous research with verifiable citations.',
      paidNotice: 'This autonomous research agent requires a paid API key configured in Settings > Secrets.',
      starters: [
        'Detailed comparison of open-source vector databases in 2026',
        'Recommended architecture for a real-time collaborative web app',
        'Security best practices for production Node.js and Express APIs',
      ],
    },
    search: {
      title: 'Live Web Search',
      subtitle: 'Query up-to-date web data with Google Search grounding for verified answers and sources.',
      placeholder: 'e.g., What are the latest updates in TypeScript and React?',
      button: 'Search',
      searching: 'Searching the web...',
      answerTitle: 'Summary',
      sourcesTitle: 'Web Sources',
      queriesTitle: 'Queries Used',
      emptyHint: 'Ask any current or technical question to receive grounded answers from Google Search.',
      starters: [
        'Latest stable features in React 19',
        'Current JavaScript bundler and Vite tooling trends',
        'WCAG AA accessibility guidelines for contrast and keyboard focus',
      ],
    },
    maps: {
      title: 'Google Maps Explorer',
      subtitle: 'Find coworking spaces, quiet coding cafes, tech hubs, and conference venues using real-time Google Maps data.',
      placeholder: 'e.g., Quiet coworking spaces with fast Wi-Fi in San Francisco',
      button: 'Explore',
      searching: 'Querying Google Maps...',
      placesTitle: 'Places Found',
      answerTitle: 'Recommendations',
      openInMaps: 'Open in Google Maps',
      reviewsLabel: 'Review snippets',
      locationReady: 'Location active',
      locationUnavailable: 'Location not shared',
      emptyHint: 'Search for tech hubs, developer-friendly cafes, or coworking venues in any city.',
      starters: [
        'Quiet cafes with Wi-Fi and power outlets in London',
        'Developer coworking spaces in Berlin',
        'Top tech conference venues in Tokyo',
      ],
    },
    video: {
      title: 'Text-to-Video Generator',
      subtitle: 'Create high-quality video clips in landscape (16:9) or portrait (9:16) aspect ratios from a text prompt.',
      promptLabel: 'Scene Description',
      placeholder: 'e.g., Cinematic slow camera move over a minimalist developer desk at sunrise, soft natural light...',
      aspectRatioLabel: 'Aspect Ratio',
      landscape: 'Landscape (16:9)',
      portrait: 'Portrait (9:16)',
      durationLabel: 'Duration',
      resolutionLabel: 'Resolution',
      generateButton: 'Generate Video',
      generating: 'Generating video (this may take 1–2 minutes)...',
      downloadVideo: 'Download Video',
      emptyHint: 'Describe the video scene, choose 16:9 or 9:16 format, and click generate.',
      paidNotice: 'Video generation (gemini-omni-1.2-flash) requires a paid API key configured in Settings > Secrets.',
      starters: [
        'Sleek dark-mode code studio monitor in soft daylight, slow dolly shot',
        'Modern glass architectural studio at golden hour, calm atmosphere',
        'Vertical abstract motion of crisp geometric steel-blue lines on dark slate',
      ],
    },
    settings: {
      title: 'Settings',
      subtitle: 'Customize interface language, AI response language, visual theme, and editor preferences.',
      languageSection: 'Language',
      languageDescription: 'Immediately updates all UI text and the language used by the AI assistant.',
      appearanceSection: 'Appearance',
      themeLabel: 'Interface Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      editorSection: 'Code Editor',
      fontSizeLabel: 'Font Size',
      wordWrapLabel: 'Word Wrap',
      tabSizeLabel: 'Tab Size',
      aiSection: 'AI Assistant',
      defaultSearchGroundingLabel: 'Enable Google Search in chat by default',
      defaultSearchGroundingDesc: 'Automatically ground coding chat responses with live web sources.',
      savedNotice: 'Preferences are saved automatically on this device.',
    },
    modal: {
      newFileTitle: 'Create New File',
      newFileDesc: 'Enter a filename with extension (e.g., component.tsx, api.ts, styles.css).',
      placeholder: 'new-file.ts',
    },
    editor: {
      lines: 'lines',
    },
  },
  es: {
    brand: 'CodeFlow',
    nav: {
      workspace: 'Editor',
      research: 'Investigación',
      search: 'Web',
      maps: 'Mapas',
      video: 'Vídeo',
      github: 'GitHub',
      generator: 'Generador',
      settings: 'Ajustes',
    },
    actions: {
      newFile: 'Nuevo archivo',
      create: 'Crear',
      cancel: 'Cancelar',
      run: 'Ejecutar',
      copy: 'Copiar',
      copied: 'Copiado',
      download: 'Descargar',
      send: 'Enviar',
      clear: 'Limpiar',
      saveToWorkspace: 'Guardar en proyecto',
      resetDefaults: 'Restablecer',
      useLocation: 'Usar mi ubicación',
      locating: 'Ubicando...',
    },
    sidebar: {
      files: 'Archivos',
      quickActions: 'Acciones rápidas',
      refactor: 'Refactorizar',
      findBugs: 'Buscar errores',
      docstrings: 'Documentar',
      addTests: 'Pruebas',
      terminal: 'Registro',
    },
    chat: {
      title: 'Asistente de código',
      placeholder: 'Pregunta sobre este archivo...',
      thinking: 'Pensando...',
      welcome: 'Hola. Soy CodeFlow, tu asistente de programación. Puedo explicar, corregir, refactorizar y generar código en tu idioma.',
      webSearchToggle: 'Búsqueda web',
      sources: 'Fuentes',
      errorPrefix: 'Error',
    },
    generator: {
      title: 'Generador de proyectos',
      subtitle: 'Describe un módulo o aplicación completa para generar sus archivos directamente en el editor.',
      promptLabel: 'Descripción del proyecto',
      promptPlaceholder: 'Ej.: Crea una app en React para notas en Markdown con filtros y guardado local...',
      button: 'Generar proyecto',
      startersTitle: 'Ejemplos rápidos',
      starters: [
        'Tablero Kanban en React con filtros y almacenamiento local',
        'API REST en Express con validación y manejo de errores',
        'Calculadora de precios interactiva en React y Tailwind CSS',
        'Utilidades TypeScript para formato de fechas y monedas',
      ],
    },
    research: {
      title: 'Investigación profunda',
      subtitle: 'Ejecuta investigación web autónoma con progreso en vivo y fuentes citadas.',
      placeholder: 'Ej.: Compara React, Svelte y SolidJS en 2026...',
      startButton: 'Iniciar investigación',
      running: 'Investigando...',
      progressTitle: 'Progreso en vivo',
      queriesTitle: 'Consultas ejecutadas',
      thoughtsTitle: 'Pasos de análisis',
      reportTitle: 'Informe final',
      sourcesTitle: 'Fuentes citadas',
      visualizationLabel: 'Incluir visualizaciones cuando sea útil',
      saveReport: 'Guardar como Markdown',
      emptyHint: 'Introduce un tema técnico para lanzar una investigación con citas verificables.',
      paidNotice: 'Este agente requiere una clave API de pago en Settings > Secrets.',
      starters: [
        'Comparativa de bases de datos vectoriales open-source en 2026',
        'Arquitectura para una app colaborativa en tiempo real',
        'Buenas prácticas de seguridad para APIs Node.js',
      ],
    },
    search: {
      title: 'Búsqueda web en vivo',
      subtitle: 'Consulta datos actualizados con Google Search para obtener respuestas verificadas.',
      placeholder: 'Ej.: ¿Cuáles son las novedades más recientes de React y TypeScript?',
      button: 'Buscar',
      searching: 'Buscando en la web...',
      answerTitle: 'Resumen',
      sourcesTitle: 'Fuentes web',
      queriesTitle: 'Consultas usadas',
      emptyHint: 'Haz una pregunta actual o técnica para obtener resultados con fuentes.',
      starters: [
        'Novedades estables de React 19',
        'Tendencias actuales en bundlers JavaScript y Vite',
        'Guías WCAG AA para contraste y teclado',
      ],
    },
    maps: {
      title: 'Explorador Google Maps',
      subtitle: 'Encuentra coworkings, cafés para programar y centros tecnológicos con datos reales de Google Maps.',
      placeholder: 'Ej.: Espacios de coworking tranquilos con buen Wi-Fi en Madrid',
      button: 'Explorar',
      searching: 'Consultando Google Maps...',
      placesTitle: 'Lugares encontrados',
      answerTitle: 'Recomendaciones',
      openInMaps: 'Abrir en Google Maps',
      reviewsLabel: 'Reseñas',
      locationReady: 'Ubicación activa',
      locationUnavailable: 'Ubicación no compartida',
      emptyHint: 'Busca espacios de trabajo, cafés o hubs tecnológicos en cualquier ciudad.',
      starters: [
        'Cafés tranquilos con Wi-Fi y enchufes en Barcelona',
        'Espacios de coworking para desarrolladores en Madrid',
        'Centros tecnológicos en Ciudad de México',
      ],
    },
    video: {
      title: 'Generador de vídeo desde texto',
      subtitle: 'Crea clips de vídeo en formato horizontal (16:9) o vertical (9:16) desde una descripción.',
      promptLabel: 'Descripción de la escena',
      placeholder: 'Ej.: Plano cinematográfico de un escritorio minimalista al amanecer...',
      aspectRatioLabel: 'Formato',
      landscape: 'Horizontal (16:9)',
      portrait: 'Vertical (9:16)',
      durationLabel: 'Duración',
      resolutionLabel: 'Resolución',
      generateButton: 'Generar vídeo',
      generating: 'Generando vídeo (puede tardar 1–2 minutos)...',
      downloadVideo: 'Descargar vídeo',
      emptyHint: 'Describe la escena, elige 16:9 o 9:16 y pulsa generar.',
      paidNotice: 'La generación de vídeo requiere una clave API de pago en Settings > Secrets.',
      starters: [
        'Escritorio de programación oscuro minimalista con luz natural suave',
        'Estudio de arquitectura moderno al atardecer',
        'Animación vertical abstracta de líneas geométricas azules sobre fondo oscuro',
      ],
    },
    settings: {
      title: 'Ajustes',
      subtitle: 'Configura el idioma de la interfaz, las respuestas de la IA, el tema y el editor.',
      languageSection: 'Idioma',
      languageDescription: 'Cambia al instante toda la interfaz y el idioma de las respuestas de la IA.',
      appearanceSection: 'Apariencia',
      themeLabel: 'Tema',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      editorSection: 'Editor de código',
      fontSizeLabel: 'Tamaño de fuente',
      wordWrapLabel: 'Ajuste de línea',
      tabSizeLabel: 'Tamaño de tabulación',
      aiSection: 'Asistente IA',
      defaultSearchGroundingLabel: 'Activar Google Search por defecto en el chat',
      defaultSearchGroundingDesc: 'Incluye fuentes web actualizadas en las respuestas del editor.',
      savedNotice: 'Los ajustes se guardan automáticamente en este dispositivo.',
    },
    modal: {
      newFileTitle: 'Crear archivo',
      newFileDesc: 'Escribe el nombre con su extensión (ej.: app.tsx, api.ts, styles.css).',
      placeholder: 'nuevo-archivo.ts',
    },
    editor: {
      lines: 'líneas',
    },
  },
  de: {
    brand: 'CodeFlow',
    nav: {
      workspace: 'Editor',
      research: 'Recherche',
      search: 'Suche',
      maps: 'Karten',
      video: 'Video',
      github: 'GitHub',
      generator: 'Generator',
      settings: 'Einstellungen',
    },
    actions: {
      newFile: 'Neue Datei',
      create: 'Erstellen',
      cancel: 'Abbrechen',
      run: 'Ausführen',
      copy: 'Kopieren',
      copied: 'Kopiert',
      download: 'Laden',
      send: 'Senden',
      clear: 'Leeren',
      saveToWorkspace: 'Im Projekt speichern',
      resetDefaults: 'Zurücksetzen',
      useLocation: 'Standort nutzen',
      locating: 'Suche Standort...',
    },
    sidebar: {
      files: 'Projektdateien',
      quickActions: 'Schnellaktionen',
      refactor: 'Refaktorieren',
      findBugs: 'Bugs finden',
      docstrings: 'Dokumentieren',
      addTests: 'Tests',
      terminal: 'Protokoll',
    },
    chat: {
      title: 'Code-Assistent',
      placeholder: 'Frage zu dieser Datei...',
      thinking: 'Denkt nach...',
      welcome: 'Hallo. Ich bin CodeFlow, dein Programmier-Assistent. Ich erkläre, repariere und schreibe Code in deiner Sprache.',
      webSearchToggle: 'Websuche',
      sources: 'Quellen',
      errorPrefix: 'Fehler',
    },
    generator: {
      title: 'Projektgenerator',
      subtitle: 'Beschreibe ein Modul oder eine App, um alle Dateien direkt im Editor zu erstellen.',
      promptLabel: 'Projektbeschreibung',
      promptPlaceholder: 'z. B. Erstelle eine React-Markdown-Notiz-App mit Tag-Filtern...',
      button: 'Projekt generieren',
      startersTitle: 'Beispiele',
      starters: [
        'Kanban-Board in React mit Statusfilter und lokalem Speicher',
        'Express-REST-API mit Validierung und Fehlerbehandlung',
        'Interaktiver Preisrechner mit React und Tailwind CSS',
        'TypeScript-Hilfsfunktionen für Datum und Währung',
      ],
    },
    research: {
      title: 'Tiefenrecherche',
      subtitle: 'Autonome Webrecherche in mehreren Schritten mit Live-Fortschritt und zitierten Quellen.',
      placeholder: 'z. B. Vergleiche React, Svelte und SolidJS im Jahr 2026...',
      startButton: 'Recherche starten',
      running: 'Recherchiert...',
      progressTitle: 'Live-Fortschritt',
      queriesTitle: 'Suchanfragen',
      thoughtsTitle: 'Analyseschritte',
      reportTitle: 'Abschlussbericht',
      sourcesTitle: 'Quellen',
      visualizationLabel: 'Visualisierungen einbeziehen',
      saveReport: 'Als Markdown speichern',
      emptyHint: 'Gib ein Thema ein, um eine Recherche mit überprüfbaren Quellen zu starten.',
      paidNotice: 'Dieser Agent benötigt einen kostenpflichtigen API-Schlüssel unter Settings > Secrets.',
      starters: [
        'Vergleich von Open-Source-Vektordatenbanken 2026',
        'Architektur für Echtzeit-Kollaborations-Apps',
        'Sicherheitsstandards für Node.js- und Express-APIs',
      ],
    },
    search: {
      title: 'Live-Websuche',
      subtitle: 'Aktuelle Informationen über Google Search mit direkt verlinkten Quellen.',
      placeholder: 'z. B. Was sind die neuesten Updates in TypeScript und React?',
      button: 'Suchen',
      searching: 'Sucht im Web...',
      answerTitle: 'Zusammenfassung',
      sourcesTitle: 'Webquellen',
      queriesTitle: 'Verwendete Anfragen',
      emptyHint: 'Stelle eine aktuelle Frage für eine quellenbasierte Antwort.',
      starters: [
        'Aktuelle Funktionen von React 19',
        'Trends bei JavaScript-Bundlern und Vite',
        'WCAG-AA-Richtlinien für Kontrast und Tastaturbedienung',
      ],
    },
    maps: {
      title: 'Google Maps Explorer',
      subtitle: 'Finde Coworking-Spaces, ruhige Coding-Cafés und Tech-Hubs mit Live-Daten aus Google Maps.',
      placeholder: 'z. B. Ruhige Coworking-Spaces mit schnellem WLAN in Berlin',
      button: 'Erkunden',
      searching: 'Durchsucht Google Maps...',
      placesTitle: 'Gefundene Orte',
      answerTitle: 'Empfehlungen',
      openInMaps: 'In Google Maps öffnen',
      reviewsLabel: 'Bewertungsauszüge',
      locationReady: 'Standort aktiv',
      locationUnavailable: 'Standort nicht geteilt',
      emptyHint: 'Suche nach Arbeitsorten, Cafés oder Tech-Standorten in einer beliebigen Stadt.',
      starters: [
        'Ruhige Cafés mit WLAN und Steckdosen in München',
        'Coworking-Spaces für Entwickler in Berlin',
        'Tech-Campus und Konferenzorte in Zürich',
      ],
    },
    video: {
      title: 'Text-zu-Video',
      subtitle: 'Erstelle Videos im Querformat (16:9) oder Hochformat (9:16) aus einer Beschreibung.',
      promptLabel: 'Szenenbeschreibung',
      placeholder: 'z. B. Ruhige Kamerafahrt über einen minimalistischen Entwicklerschreibtisch bei Sonnenaufgang...',
      aspectRatioLabel: 'Format',
      landscape: 'Querformat (16:9)',
      portrait: 'Hochformat (9:16)',
      durationLabel: 'Dauer',
      resolutionLabel: 'Auflösung',
      generateButton: 'Video erstellen',
      generating: 'Video wird erstellt (ca. 1–2 Minuten)...',
      downloadVideo: 'Video herunterladen',
      emptyHint: 'Beschreibe die Szene, wähle 16:9 oder 9:16 und starte die Erstellung.',
      paidNotice: 'Videogenerierung benötigt einen kostenpflichtigen API-Schlüssel unter Settings > Secrets.',
      starters: [
        'Schlichter dunkler Coding-Monitor im Morgenlicht',
        'Modernes Architekturstudio zur goldenen Stunde',
        'Vertikale abstrakte Animation blauer geometrischer Linien',
      ],
    },
    settings: {
      title: 'Einstellungen',
      subtitle: 'Sprache der Oberfläche, KI-Antwortsprache, Design und Editor-Optionen anpassen.',
      languageSection: 'Sprache',
      languageDescription: 'Ändert sofort alle Texte der App sowie die Antwortsprache der KI.',
      appearanceSection: 'Erscheinungsbild',
      themeLabel: 'Farbschema',
      themeDark: 'Dunkel',
      themeLight: 'Hell',
      editorSection: 'Code-Editor',
      fontSizeLabel: 'Schriftgröße',
      wordWrapLabel: 'Zeilenumbruch',
      tabSizeLabel: 'Tabulatorbreite',
      aiSection: 'KI-Assistent',
      defaultSearchGroundingLabel: 'Google Search standardmäßig im Chat aktivieren',
      defaultSearchGroundingDesc: 'Ergänzt Antworten im Editor automatisch mit aktuellen Webquellen.',
      savedNotice: 'Einstellungen werden automatisch lokal gespeichert.',
    },
    modal: {
      newFileTitle: 'Neue Datei erstellen',
      newFileDesc: 'Dateiname mit Erweiterung eingeben (z. B. app.tsx, api.ts, styles.css).',
      placeholder: 'neue-datei.ts',
    },
    editor: {
      lines: 'Zeilen',
    },
  },
  pt: {
    brand: 'CodeFlow',
    nav: {
      workspace: 'Editor',
      research: 'Pesquisa',
      search: 'Web',
      maps: 'Mapas',
      video: 'Vídeo',
      github: 'GitHub',
      generator: 'Gerador',
      settings: 'Ajustes',
    },
    actions: {
      newFile: 'Novo arquivo',
      create: 'Criar',
      cancel: 'Cancelar',
      run: 'Executar',
      copy: 'Copiar',
      copied: 'Copiado',
      download: 'Baixar',
      send: 'Enviar',
      clear: 'Limpar',
      saveToWorkspace: 'Salvar no projeto',
      resetDefaults: 'Restaurar',
      useLocation: 'Usar localização',
      locating: 'Localizando...',
    },
    sidebar: {
      files: 'Arquivos',
      quickActions: 'Ações rápidas',
      refactor: 'Refatorar',
      findBugs: 'Buscar bugs',
      docstrings: 'Documentar',
      addTests: 'Testes',
      terminal: 'Registro',
    },
    chat: {
      title: 'Assistente de código',
      placeholder: 'Pergunte sobre este arquivo...',
      thinking: 'Pensando...',
      welcome: 'Olá. Sou o CodeFlow, seu assistente de programação. Posso explicar, corrigir e gerar código no seu idioma.',
      webSearchToggle: 'Busca Web',
      sources: 'Fontes',
      errorPrefix: 'Erro',
    },
    generator: {
      title: 'Gerador de projetos',
      subtitle: 'Descreva um módulo ou aplicação para gerar todos os arquivos diretamente no editor.',
      promptLabel: 'Descrição do projeto',
      promptPlaceholder: 'Ex.: Crie um app React de notas em Markdown com filtros...',
      button: 'Gerar projeto',
      startersTitle: 'Exemplos rápidos',
      starters: [
        'Quadro Kanban em React com filtros e salvamento local',
        'API REST em Express com validação e tratamento de erros',
        'Calculadora de preços interativa em React e Tailwind CSS',
        'Utilitários TypeScript para datas e moedas',
      ],
    },
    research: {
      title: 'Pesquisa profunda',
      subtitle: 'Execute pesquisa web autônoma com progresso ao vivo e fontes citadas.',
      placeholder: 'Ex.: Compare React, Svelte e SolidJS em 2026...',
      startButton: 'Iniciar pesquisa',
      running: 'Pesquisando...',
      progressTitle: 'Progresso ao vivo',
      queriesTitle: 'Consultas executadas',
      thoughtsTitle: 'Etapas de análise',
      reportTitle: 'Relatório final',
      sourcesTitle: 'Fontes citadas',
      visualizationLabel: 'Incluir visualizações quando útil',
      saveReport: 'Salvar como Markdown',
      emptyHint: 'Digite um tema técnico para iniciar uma pesquisa com citações.',
      paidNotice: 'Este agente requer uma chave API paga em Settings > Secrets.',
      starters: [
        'Comparativo de bancos vetoriais open-source em 2026',
        'Arquitetura para app colaborativo em tempo real',
        'Boas práticas de segurança para APIs Node.js',
      ],
    },
    search: {
      title: 'Busca Web ao vivo',
      subtitle: 'Consulte dados atualizados via Google Search com fontes verificáveis.',
      placeholder: 'Ex.: Quais as novidades mais recentes do React e TypeScript?',
      button: 'Buscar',
      searching: 'Buscando na web...',
      answerTitle: 'Resumo',
      sourcesTitle: 'Fontes web',
      queriesTitle: 'Consultas usadas',
      emptyHint: 'Faça uma pergunta técnica ou atual para obter resultados com fontes.',
      starters: [
        'Novos recursos estáveis do React 19',
        'Tendências de bundlers JavaScript e Vite',
        'Diretrizes WCAG AA para contraste e teclado',
      ],
    },
    maps: {
      title: 'Explorador Google Maps',
      subtitle: 'Encontre coworkings, cafés para programar e polos de tecnologia com dados do Google Maps.',
      placeholder: 'Ex.: Espaços de coworking tranquilos com Wi-Fi rápido em São Paulo',
      button: 'Explorar',
      searching: 'Consultando Google Maps...',
      placesTitle: 'Locais encontrados',
      answerTitle: 'Recomendações',
      openInMaps: 'Abrir no Google Maps',
      reviewsLabel: 'Trechos de avaliações',
      locationReady: 'Localização ativa',
      locationUnavailable: 'Localização não compartilhada',
      emptyHint: 'Pesquise espaços de trabalho ou cafés para desenvolvedores em qualquer cidade.',
      starters: [
        'Cafés tranquilos com Wi-Fi e tomadas em Lisboa',
        'Coworkings para desenvolvedores em São Paulo',
        'Centros de tecnologia no Rio de Janeiro',
      ],
    },
    video: {
      title: 'Texto para Vídeo',
      subtitle: 'Crie vídeos em paisagem (16:9) ou retrato (9:16) a partir de um texto.',
      promptLabel: 'Descrição da cena',
      placeholder: 'Ex.: Plano cinematográfico de uma mesa minimalista de programador ao amanhecer...',
      aspectRatioLabel: 'Proporção',
      landscape: 'Paisagem (16:9)',
      portrait: 'Retrato (9:16)',
      durationLabel: 'Duração',
      resolutionLabel: 'Resolução',
      generateButton: 'Gerar vídeo',
      generating: 'Gerando vídeo (pode levar 1–2 minutos)...',
      downloadVideo: 'Baixar vídeo',
      emptyHint: 'Descreva a cena, escolha 16:9 ou 9:16 e gere o vídeo.',
      paidNotice: 'A geração de vídeo requer uma chave API paga em Settings > Secrets.',
      starters: [
        'Monitor escuro minimalista em luz natural suave',
        'Estúdio moderno de arquitetura ao pôr do sol',
        'Animação vertical abstrata de linhas geométricas azuis',
      ],
    },
    settings: {
      title: 'Ajustes',
      subtitle: 'Personalize idioma, respostas da IA, tema e preferências do editor.',
      languageSection: 'Idioma',
      languageDescription: 'Altera imediatamente a interface e o idioma das respostas da IA.',
      appearanceSection: 'Aparência',
      themeLabel: 'Tema da interface',
      themeDark: 'Escuro',
      themeLight: 'Claro',
      editorSection: 'Editor de código',
      fontSizeLabel: 'Tamanho da fonte',
      wordWrapLabel: 'Quebra de linha automática',
      tabSizeLabel: 'Tamanho da tabulação',
      aiSection: 'Assistente IA',
      defaultSearchGroundingLabel: 'Ativar Google Search por padrão no chat',
      defaultSearchGroundingDesc: 'Adiciona fontes web atualizadas automaticamente nas respostas.',
      savedNotice: 'Preferências salvas automaticamente neste dispositivo.',
    },
    modal: {
      newFileTitle: 'Criar arquivo',
      newFileDesc: 'Informe o nome com extensão (ex.: app.tsx, api.ts, styles.css).',
      placeholder: 'novo-arquivo.ts',
    },
    editor: {
      lines: 'linhas',
    },
  },
  ja: {
    brand: 'CodeFlow',
    nav: {
      workspace: 'エディタ',
      research: 'リサーチ',
      search: '検索',
      maps: 'マップ',
      video: '動画',
      github: 'GitHub',
      generator: '生成',
      settings: '設定',
    },
    actions: {
      newFile: '新規ファイル',
      create: '作成',
      cancel: 'キャンセル',
      run: '実行',
      copy: 'コピー',
      copied: 'コピー済',
      download: '保存',
      send: '送信',
      clear: '消去',
      saveToWorkspace: 'プロジェクトに保存',
      resetDefaults: '初期化',
      useLocation: '現在地を使う',
      locating: '取得中...',
    },
    sidebar: {
      files: 'ファイル',
      quickActions: 'クイック操作',
      refactor: 'リファクタ',
      findBugs: 'バグ検出',
      docstrings: 'コメント追加',
      addTests: 'テスト作成',
      terminal: '実行ログ',
    },
    chat: {
      title: 'コードアシスタント',
      placeholder: 'このファイルについて質問...',
      thinking: '処理中...',
      welcome: 'こんにちは。CodeFlow です。選択した言語でコードの解説・修正・リファクタリング・生成を行います。',
      webSearchToggle: 'Web検索',
      sources: '出典',
      errorPrefix: 'エラー',
    },
    generator: {
      title: 'プロジェクト生成',
      subtitle: '機能やアプリを説明すると、エディタ内に複数ファイルを直接生成します。',
      promptLabel: 'プロジェクトの説明',
      promptPlaceholder: '例：タグ絞り込みとローカル保存付きの React Markdown メモアプリを作成...',
      button: '生成する',
      startersTitle: 'テンプレート例',
      starters: [
        'ステータス絞り込みとローカル保存付きの React カンバンボード',
        'バリデーションとエラー処理を備えた Express REST API',
        'React と Tailwind CSS による料金計算ツール',
        '日付・通貨フォーマット用の TypeScript ユーティリティ',
      ],
    },
    research: {
      title: 'ディープリサーチ',
      subtitle: '進捗と引用元を確認できる自律的なマルチステップWeb調査を実行します。',
      placeholder: '例：2026年時点の React・Svelte・SolidJS を性能とエコシステムで比較...',
      startButton: '調査を開始',
      running: '調査中...',
      progressTitle: '進行状況',
      queriesTitle: '実行した検索',
      thoughtsTitle: '分析ステップ',
      reportTitle: '最終レポート',
      sourcesTitle: '引用元',
      visualizationLabel: '必要に応じて図表を含める',
      saveReport: 'Markdownとして保存',
      emptyHint: '技術テーマを入力して出典付きの調査レポートを作成できます。',
      paidNotice: 'このエージェントは Settings > Secrets で有料 API キーの設定が必要です。',
      starters: [
        '2026年のオープンソース・ベクトルDBの比較',
        'リアルタイム共同編集Webアプリの推奨アーキテクチャ',
        'Node.js / Express API のセキュリティベストプラクティス',
      ],
    },
    search: {
      title: 'ライブWeb検索',
      subtitle: 'Google Search の最新情報をもとに、出典付きの回答を取得します。',
      placeholder: '例：React と TypeScript の最新アップデートは？',
      button: '検索',
      searching: 'Webを検索中...',
      answerTitle: '回答',
      sourcesTitle: 'Web出典',
      queriesTitle: '使用したクエリ',
      emptyHint: '最新情報や技術的な質問を入力してください。',
      starters: [
        'React 19 の最新安定機能',
        'JavaScript バンドラーと Vite の最新動向',
        'WCAG AA のコントラストとキーボード操作基準',
      ],
    },
    maps: {
      title: 'Google マップ検索',
      subtitle: 'Google マップの実データからコワーキングスペース、作業カフェ、テック拠点を探索します。',
      placeholder: '例：東京で静かかつ高速Wi-Fiがあるコワーキングスペース',
      button: '探索',
      searching: 'マップを検索中...',
      placesTitle: '見つかった場所',
      answerTitle: 'おすすめ',
      openInMaps: 'Google マップで開く',
      reviewsLabel: '口コミ抜粋',
      locationReady: '位置情報オン',
      locationUnavailable: '位置情報未共有',
      emptyHint: '都市名や条件を入力して開発者向けスポットを検索できます。',
      starters: [
        '渋谷で電源とWi-Fiがある静かな作業カフェ',
        '東京駅周辺のエンジニア向けコワーキング',
        '大阪の主要テックカンファレンス会場',
      ],
    },
    video: {
      title: 'テキストから動画生成',
      subtitle: 'テキストプロンプトから横向き (16:9) または縦向き (9:16) の動画を生成します。',
      promptLabel: 'シーンの説明',
      placeholder: '例：朝日が差し込むミニマルな開発者デスクをゆっくりと映すシネマティック映像...',
      aspectRatioLabel: 'アスペクト比',
      landscape: '横向き (16:9)',
      portrait: '縦向き (9:16)',
      durationLabel: '長さ',
      resolutionLabel: '解像度',
      generateButton: '動画を生成',
      generating: '動画を生成中（1〜2分かかります）...',
      downloadVideo: '動画を保存',
      emptyHint: '映像の内容を入力し、16:9 または 9:16 を選んで生成してください。',
      paidNotice: '動画生成には Settings > Secrets で有料 API キーの設定が必要です。',
      starters: [
        '柔らかな自然光に包まれたダークモード開発デスクのカット',
        '夕暮れ時のモダンなガラス張り建築スタジオ',
        'ダーク背景に青い幾何学ラインが流れる縦型モーション',
      ],
    },
    settings: {
      title: '設定',
      subtitle: '表示言語、AI応答言語、テーマ、エディタ設定を変更できます。',
      languageSection: '言語',
      languageDescription: 'アプリ全体と AI アシスタントの応答言語を即座に切り替えます。',
      appearanceSection: '外観',
      themeLabel: 'テーマ',
      themeDark: 'ダーク',
      themeLight: 'ライト',
      editorSection: 'コードエディタ',
      fontSizeLabel: '文字サイズ',
      wordWrapLabel: '右端で折り返す',
      tabSizeLabel: 'タブ幅',
      aiSection: 'AIアシスタント',
      defaultSearchGroundingLabel: 'チャットで Google Search をデフォルト有効にする',
      defaultSearchGroundingDesc: 'エディタ内の回答に最新Webソースを自動参照します。',
      savedNotice: '設定はこのデバイスに自動保存されます。',
    },
    modal: {
      newFileTitle: '新規ファイル作成',
      newFileDesc: '拡張子付きのファイル名を入力してください（例：app.tsx, api.ts, styles.css）。',
      placeholder: 'new-file.ts',
    },
    editor: {
      lines: '行',
    },
  },
};
