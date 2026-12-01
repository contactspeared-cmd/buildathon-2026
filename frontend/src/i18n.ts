import type { Language } from './types';

type CopyDict = {
  prototypeBanner: string;
  navSchedules: string;
  navBook: string;
  navAdvisories: string;
  navGuide: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  departingFrom: string;
  allDestinations: string;
  whereToBookBtn: string;
  tripDetailsBtn: string;
  bookTitle: string;
  bookSubtitle: string;
  advisoriesTitle: string;
  advisoriesSubtitle: string;
  guideTitle: string;
  guideSubtitle: string;
  alternativesTitle: string;
};

export const copy: Record<Language, CopyDict> = {
  en: {
    prototypeBanner:
      'Zamboanga City Ferry Information Hub · Official-first status & booking links. Confirm with the operator before boarding.',
    navSchedules: 'Schedules',
    navBook: 'Where to book',
    navAdvisories: 'Advisories',
    navGuide: 'Travel guide',
    heroEyebrow: 'A simpler way between islands',
    heroTitle: 'Find your next ferry.',
    heroSubtitle:
      'Compare schedules. Check Coast Guard holds and alternatives. Book through official channels.',
    departingFrom: 'Departing from Port of Zamboanga',
    allDestinations: 'All destinations',
    whereToBookBtn: 'Where to book',
    tripDetailsBtn: 'Trip details',
    bookTitle: 'Where to book your ferry.',
    bookSubtitle:
      'Official operator websites and authorized port counters are listed first to help you avoid fixers. VintaPort does not sell tickets.',
    advisoriesTitle: 'Before you set sail.',
    advisoriesSubtitle:
      'Combined Philippine Coast Guard sea travel advisories, DOTr/MARINA fleet notices, and operator timetable updates.',
    guideTitle: 'A little preparation. A smoother trip.',
    guideSubtitle:
      'Port of Zamboanga terminal tips, ticketing reminders, and what to bring before you board.',
    alternativesTitle: 'Alternative sailings on this route',
  },
  cbk: {
    prototypeBanner:
      'Centro de Informacion para na Ferry de Zamboanga · Mira el estado y donde cumpra ticket oficial antes de subi na barco.',
    navSchedules: 'Horario',
    navBook: 'Donde cumpra',
    navAdvisories: 'Aviso',
    navGuide: 'Guia de viaje',
    heroEyebrow: 'Mas facil el viaje entre islas',
    heroTitle: 'Busca el di tuyo ferry.',
    heroSubtitle:
      'Compara horario, chequia el aviso del Coast Guard y busca alternativa si hay suspension.',
    departingFrom: 'Salida desde Puerto de Zamboanga',
    allDestinations: 'Todos destinos',
    whereToBookBtn: 'Donde cumpra',
    tripDetailsBtn: 'Detalles',
    bookTitle: 'Donde cumpra ticket oficial.',
    bookSubtitle:
      'Una na lista el website del operador y el taquilla oficial na puerto para evita fixer. No hay venta de ticket aqui.',
    advisoriesTitle: 'Antes de sali na mar.',
    advisoriesSubtitle:
      'Aviso del Philippine Coast Guard, DOTr/MARINA y cambio de horario de mga operador.',
    guideTitle: 'Preparacion antes de viaje.',
    guideSubtitle:
      'Consejos na terminal del Puerto de Zamboanga y guia para evita fixer.',
    alternativesTitle: 'Otro barco disponible na este ruta',
  },
  fil: {
    prototypeBanner:
      'Zamboanga City Ferry Information Hub · Opisyal na mga link at status ng biyahe. Kumpirmahin sa operator bago sumakay.',
    navSchedules: 'Mga Iskedyul',
    navBook: 'Saan mag-book',
    navAdvisories: 'Mga Abiso',
    navGuide: 'Gabay sa Biyahe',
    heroEyebrow: 'Mas madaling pagtawid sa mga isla',
    heroTitle: 'Hanapin ang susunod mong ferry.',
    heroSubtitle:
      'Ikumpara ang iskedyul, tingnan ang abiso ng Coast Guard, at mag-book sa opisyal na channel.',
    departingFrom: 'Mula sa Port of Zamboanga',
    allDestinations: 'Lahat ng destinasyon',
    whereToBookBtn: 'Saan mag-book',
    tripDetailsBtn: 'Detalye',
    bookTitle: 'Saan opisyal na makakabili ng tiket.',
    bookSubtitle:
      'Nauuna ang website ng operator at awtorisadong counter sa pantalan upang makaiwas sa fixer.',
    advisoriesTitle: 'Bago pumalaot.',
    advisoriesSubtitle:
      'Pinagsamang sea travel advisory ng Philippine Coast Guard, DOTr/MARINA, at mga operator.',
    guideTitle: 'Kaunting paghahanda. Mas maayos na biyahe.',
    guideSubtitle:
      'Mga tip sa terminal ng Zamboanga, paalala sa pagbili ng tiket, at mga dapat dalhin bago sumakay.',
    alternativesTitle: 'Mga alternatibong biyahe sa rutang ito',
  },
};
