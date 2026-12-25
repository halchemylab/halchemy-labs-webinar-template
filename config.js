/* Edit this file and replace assets/ to create your next event. No secrets belong here. */
window.EVENT_CONFIG = {
  // EVENT STATUS & SCHEDULING — ISO timestamps must include a UTC offset.
  // auto uses the schedule AND the explicit broadcast/replay confirmations below.
  status: {
    override: 'auto', // auto | upcoming | starting-soon | live | ended | on-demand
    startsAt: '2027-01-10T10:00:00-08:00',
    endsAt: '2027-01-10T10:30:00-08:00',
    timeZone: 'America/Los_Angeles',
    broadcastConfirmed: false, // Set true only after verifying the broadcast is live.
    recordingReady: false, // Set true only after verifying the recording is playable.
    replayAvailableAt: null // Optional ISO timestamp; recordingReady is still required.
  },
  // COMPANY BRANDING — use relative paths for your own logos.
  company: {
    name: 'Halchemy Labs', product: 'Halchemy Events', website: 'https://www.halchemy-labs.com/',
    logo: '', accentLight: '#006b60', accentDark: '#84e2cb', support: ''
  },
  // EVENT DETAILS
  event: {
    id: 'halchemy-webinar-demo-2027', title: 'Beyond Zoom: The Future of Business Webinars',
    subtitle: 'Deliver smarter, branded digital events without unnecessary complexity.',
    language: 'English', price: 'Free', tentative: true,
    description: [
      'What if your next webinar could be more than a video meeting?',
      'Discover how businesses can deliver professional, interactive and fully branded digital events using a lightweight technology stack.',
      'This live demonstration introduces an alternative approach to traditional webinar platforms, combining livestreaming, audience engagement, downloadable resources and an on-demand content experience into a single branded event website.',
      'Learn how Halchemy Labs applies workflow optimization and automation principles to simplify webinar operations while creating a more valuable experience for attendees.'
    ],
    consultationTitle: 'Ready to rethink your next webinar?',
    consultationText: 'Discover how Halchemy Labs can help you deliver a streamlined, professional and branded digital event experience.'
  },
  // SPEAKER INFORMATION — leave photo empty until an approved photograph is available.
  speaker: {
    name: 'Henry Pai', initials: 'HP', photo: '', title: 'Founder, Halchemy Labs',
    specialty: 'Applied AI & Data Scientist | Workflow Automation & Digital Event Solutions',
    bio: [
      'Henry Pai is the founder of Halchemy Labs, where he designs lean technology solutions that help organizations improve operational efficiency through automation, analytics and intelligent workflows.',
      "His professional experience spans end-to-end webinar operations, digital marketing, business process automation, data analytics and web development. He holds a bachelor’s degree in Computer Science and East Asian Studies from New York University.",
      'His approach combines practical business experience with technical expertise to create efficient, sustainable and user-focused systems.'
    ], professionalUrl: ''
  },
  // EXTERNAL INTEGRATIONS — empty strings are intentional, visible placeholders.
  integrations: {
    youtubeLiveId: '', youtubeReplayId: '', registrationUrl: '', surveyUrl: '', bookingUrl: '',
    engagement: { name: 'Slido', url: '', code: '', qrImage: '' }
  },
  // RESOURCES — a blank URL disables the corresponding download.
  resources: {
    presentation: { title: 'Presentation slides', detail: 'PDF · Session presentation', url: '' },
    documents: [], // { title: 'Worksheet', detail: 'PDF', url: 'assets/worksheet.pdf' }
    links: [] // { title: 'Further reading', detail: 'Website', url: 'https://example.com' }
  },
  // AGENDA
  agenda: [
    { time: '00:00–03:00', title: 'Welcome and live platform demonstration' },
    { time: '03:00–08:00', title: 'The challenges of traditional business webinars' },
    { time: '08:00–15:00', title: 'Introducing the modern digital event experience' },
    { time: '15:00–21:00', title: 'How lightweight webinar infrastructure works' },
    { time: '21:00–25:00', title: 'Business applications and service opportunities' },
    { time: '25:00–30:00', title: 'Audience Q&A and closing' }
  ],
  // KEY TAKEAWAYS
  takeaways: [
    'A professional webinar does not necessarily require an expensive dedicated webinar platform.',
    'A branded event website can bring video, audience participation and resources together in one experience.',
    'A reusable technology stack can simplify event operations.',
    'Webinars can become permanent, on-demand marketing assets.',
    'Businesses can focus on delivering valuable content while Halchemy Labs supports the technical experience.'
  ],
  // RECORDING CHAPTERS — optional; seconds are relative to the recording.
  chapters: [
    { seconds: 0, title: 'Welcome & platform demonstration' },
    { seconds: 180, title: 'Rethinking business webinars' },
    { seconds: 480, title: 'The modern event experience' },
    { seconds: 900, title: 'Behind the infrastructure' },
    { seconds: 1260, title: 'Business applications' },
    { seconds: 1500, title: 'Audience Q&A' }
  ],
  // FEATURE TOGGLES — demoMode MUST remain false for production attendees.
  features: { syncStatus: true, demoMode: false, notes: true, calendar: true, chapters: true, consultation: true }
};
