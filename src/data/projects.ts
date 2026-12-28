export interface ProjectItem {
  id: string;
  number: string;
  name: string;
  tagline: string;
  subtitle: string;
  description: string;
  liveUrl: string;
  techPills: string[];
  ctaLabel?: string;
  /** Light the scene takes on while this project is in front. */
  accent: string;
  previewType:
    | 'balaji'
    | 'pooja'
    | 'jic'
    | 'rkk'
    | 'jecrc'
    | 'prozify'
    | 'truetalk'
    | 'aryan'
    | 'marbles'
    | 'majisa';
}

/** Shown in this order. */
export const PROJECT_ITEMS: ProjectItem[] = [
  {
    id: 'balaji-tiles',
    number: '01 / 10',
    name: 'Balaji Tiles',
    tagline: 'Elegance in Every Tile',
    subtitle: 'Premium Tiles for Modern Spaces',
    description:
      'A modern, responsive website for a premium tiles brand showcasing their collections with elegant design and smooth user experience.',
    liveUrl: 'https://balajitiles.com',
    techPills: ['React', 'Tailwind CSS', 'Framer Motion', 'Responsive'],
    ctaLabel: 'EXPLORE COLLECTION →',
    accent: '#d9a066',
    previewType: 'balaji',
  },
  {
    id: 'majisa-cosmetics',
    number: '02 / 10',
    name: 'Majisa Cosmetics',
    tagline: 'Restoring Radiance. Elevating Beauty.',
    subtitle: 'Botanical Beauty, Retail & Wholesale',
    description:
      'An online store for a botanical beauty brand, with shoppable categories for lipstick, face wash and lip care, for retail and wholesale orders.',
    liveUrl: 'https://majisacosmetics.com',
    techPills: ['Next.js', 'E-commerce', 'Responsive'],
    accent: '#f0a58f',
    previewType: 'majisa',
  },
  {
    id: 'pooja-clinic',
    number: '03 / 10',
    name: 'Pooja Speech & Hearing Clinic',
    tagline: 'Better Hearing Brighter Futures',
    subtitle: 'Dedicated Audiology & Speech Therapy',
    description:
      'A comprehensive healthcare portal offering diagnostic hearing evaluations, speech therapy solutions, and online appointment booking.',
    liveUrl: 'https://poojaspeechandhearing.in',
    techPills: ['React', 'TypeScript', 'Healthcare UI', 'Responsive'],
    ctaLabel: 'Book Appointment →',
    accent: '#58b3ad',
    previewType: 'pooja',
  },
  {
    id: 'jic-foundation',
    number: '04 / 10',
    name: 'JIC Foundation',
    tagline: 'Ideas Create Change',
    subtitle: 'Empowering Grassroots Innovation',
    description:
      'An institutional digital platform for social empowerment and youth initiatives, facilitating community outreach and educational development.',
    liveUrl: 'https://jicfoundation.co.in',
    techPills: ['React', 'Next.js', 'CSS Modules', 'Accessible'],
    ctaLabel: 'Learn More →',
    accent: '#68b39f',
    previewType: 'jic',
  },
  {
    id: 'balaji-marbles',
    number: '05 / 10',
    name: 'Balaji Marbles',
    tagline: 'Marble, Granite & Onyx',
    subtitle: 'Natural Stone Supplier',
    description:
      'A catalogue website for a natural stone supplier, with marble, travertine, onyx and granite collections and a downloadable brochure.',
    liveUrl: 'https://balajimarbles.com',
    techPills: ['WordPress', 'Catalogue', 'Responsive'],
    accent: '#6fa8dc',
    previewType: 'marbles',
  },
  {
    id: 'aryan-tech',
    number: '06 / 10',
    name: 'Aryan Tech',
    tagline: 'Next-Gen IT & Digital Solutions',
    subtitle: 'Cloud Transformation & Engineering',
    description:
      'A digital agency and technology consultancy platform delivering tailored software engineering and cloud transformation solutions.',
    liveUrl: 'https://aryantech.vercel.app',
    techPills: ['React', 'TypeScript', 'Tailwind CSS', 'Portfolio'],
    ctaLabel: 'Get Started →',
    accent: '#6dbccb',
    previewType: 'aryan',
  },
  {
    id: 'rkk-constructions',
    number: '07 / 10',
    name: 'RKK Constructions',
    tagline: 'Building Stronger Tomorrows',
    subtitle: 'Commercial & Residential Infrastructure',
    description:
      'A corporate digital presence for an infrastructure and construction enterprise, highlighting engineering scale and landmark civil projects.',
    liveUrl: 'https://rkkconstructions.com',
    techPills: ['React', 'Modern Web', 'Performance', 'Responsive'],
    ctaLabel: 'View Portfolio →',
    accent: '#d9905c',
    previewType: 'rkk',
  },
  {
    id: 'jecrc-challenge',
    number: '08 / 10',
    name: 'JECRC Entrepreneur Challenge',
    tagline: 'Ideas Today, Impact Tomorrow.',
    subtitle: 'National Startup & Pitching Summit',
    description:
      'The flagship annual startup and venture summit platform, managing founder registrations, competition tracks, and investor showcases.',
    liveUrl: 'https://jecrentrepreneurchallenge.co.in',
    techPills: ['React', 'Firebase', 'Tailwind CSS', 'Event Portal'],
    ctaLabel: 'Know More →',
    accent: '#e0ac5a',
    previewType: 'jecrc',
  },
  {
    id: 'prozify',
    number: '09 / 10',
    name: 'Prozify',
    tagline: 'Build Your Productivity',
    subtitle: 'Streamlined Workflows for Modern Teams',
    description:
      'A modern workflow productivity and team management SaaS suite designed to streamline project lifecycles and team velocity.',
    liveUrl: 'https://prozify.com',
    techPills: ['React', 'TypeScript', 'Tailwind CSS', 'SaaS'],
    ctaLabel: 'Learn More →',
    accent: '#8199e6',
    previewType: 'prozify',
  },
  {
    id: 'truetalk',
    number: '10 / 10',
    name: 'Truetalk',
    tagline: 'Speak Freely Connect Deeply',
    subtitle: 'Real-time Audio & Social Platform',
    description:
      'A next-generation real-time voice and communication platform engineered for spontaneous audio conversations and community rooms.',
    liveUrl: 'https://truetalk.co.in',
    techPills: ['React', 'WebRTC', 'Socket.io', 'Realtime'],
    ctaLabel: 'Explore Features →',
    accent: '#a48fdf',
    previewType: 'truetalk',
  },
];
