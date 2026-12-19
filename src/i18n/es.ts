import type { Dictionary } from './types';

export const es: Dictionary = {
  tabs: {
    today: 'Hoy',
    history: 'Historial',
    settings: 'Ajustes',
  },
  today: {
    inBodyNow: 'En tu cuerpo ahora',
    atBedtime: 'Al acostarte ({{time}})',
    belowThresholdAt: 'Por debajo de {{mg}} mg a las {{time}}',
    belowThresholdNow: 'Por debajo de {{mg}} mg ahora',
    belowThresholdNotSoon: 'No baja de {{mg}} mg en las próximas 48 h',
    todayTotal: 'Hoy: {{mg}} de {{limit}} mg',
    addDrink: 'Agregar bebida',
    placeholder: 'La curva de cafeína llega pronto.',
  },
  log: {
    title: 'Agregar bebida',
    quickAdd: 'Agregado rápido (se registra ahora)',
    placeholder: 'El registro completo de bebidas llega pronto.',
  },
  history: {
    placeholder: 'Los totales diarios llegan pronto.',
  },
  settings: {
    disclaimersTitle: 'Avisos',
    sourcesTitle: 'Fuentes',
    placeholder: 'Los ajustes personales llegan pronto.',
  },
  disclaimers: {
    estimates:
      'Las cantidades son estimaciones, no resultados exactos. Los granos, las recetas y las porciones de las cafeterías varían mucho, al igual que la absorción y la sensibilidad personal a la cafeína, que dependen de muchos factores.',
    medical:
      'No es consejo médico. Quien tome medicación, esté embarazada o tenga una enfermedad hepática debe consultar a un profesional de la salud.',
  },
  units: {
    mg: '{{value}} mg',
    mgRange: '{{mg}} mg ({{low}}–{{high}})',
    ml: '{{value}} ml',
    floz: '{{value}} fl oz',
  },
  drinks: {
    brewedCoffee: 'Café de filtro',
    filterCoffeeEu: 'Café de filtro (UE)',
    brewedDecaf: 'Café de filtro descafeinado',
    espressoSingle: 'Espresso',
    espressoDouble: 'Espresso doble',
    decafEspresso: 'Espresso descafeinado',
    instantCoffee: 'Café instantáneo',
    nespressoOriginalEspresso: 'Nespresso Original espresso',
    nespressoOriginalLungo: 'Nespresso Original lungo',
    nespressoOriginalDecaf: 'Nespresso Original descafeinado',
    nespressoVertuoEspresso: 'Nespresso Vertuo espresso',
    nespressoVertuoDouble: 'Nespresso Vertuo espresso doble',
    nespressoVertuoGranLungo: 'Nespresso Vertuo gran lungo',
    nespressoVertuoMug: 'Nespresso Vertuo mug',
    nespressoVertuoAlto: 'Nespresso Vertuo alto',
    nespressoVertuoDecaf: 'Nespresso Vertuo descafeinado',
    latte: 'Latte',
    cappuccino: 'Capuchino',
    flatWhite: 'Flat white',
    cortado: 'Cortado',
    americano: 'Americano',
    bottledColdBrew: 'Cold brew envasado',
  },
  brewMethods: {
    pourOver: 'V60 / pour-over',
    drip: 'Cafetera de filtro',
    aeropress: 'AeroPress',
    frenchPress: 'Prensa francesa',
    coldBrew: 'Cold brew',
    moka: 'Cafetera moka',
    espresso: 'Espresso',
    lungo: 'Lungo',
    ristretto: 'Ristretto',
  },
};
