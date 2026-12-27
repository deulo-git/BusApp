import type { Language } from './strings';

/**
 * What the app asks while there is nothing saved: where the rider is going. Some are written
 * whole; the rest put each destination in each question, so all destinations must fit in all.
 */
type Parts = { whole: string[]; questions: string[]; to: string[] };

const PARTS: Record<Language, Parts> = {
  ca: {
    whole: [
      'Quin bus agafes cada dia?', 'On et dirigeixes avui?', 'On vas?', 'Cap on anem?', 'Quina és la teva parada?', 'On et portem?', 'Quin és el teu pròxim destí?', "D'on surts avui?",
      'Quin és el teu trajecte de cada dia?', 'On has quedat?', 'Quina línia és la teva?', 'Cap a quina banda vas?', 'On comença el teu dia?', "On t'espera el dia?", 'Quin bus no vols perdre?', 'On baixes?',
      'On puges?', 'Quina parada tens més a prop?', 'Tens pla per avui?', 'Fem un tomb per Girona?', 'Creuem la ciutat?', 'Quin camí fas avui?', 'Quina parada saps de memòria?', 'On vas quan surts de casa?',
      "On vols ser d'aquí a una estona?", 'Vas o tornes?', 'Quin és el teu bus de confiança?', "A quina parada t'esperem?", 'On et duen avui els plans?', 'Quin barri toca avui?', 'Quina ruta fem?', 'Comencem per la teva parada?',
      "On t'agradaria anar?", 'Quin trajecte repeteixes més?', 'Ja saps on vas?', 'A punt per sortir?', 'Quin bus et va millor?', 'Amb quina línia comences el dia?', 'On acaba el teu viatge?', 'Següent parada?',
    ],
    questions: ['Avui vas {}?', 'Cap {}?', 'Et portem {}?', 'Quin bus et porta {}?', 'Tens pressa per arribar {}?', 'Anem {}?', 'Com vas {} avui?', 'Toca anar {}?', 'A quina hora vas {}?', 'Agafes el bus per anar {}?', "Tens ganes d'anar {}?", 'Vas sovint {}?'],
    to: [
      'a la feina', 'a casa', 'a classe', "a l'institut", 'a la universitat', "a l'escola", 'a la biblioteca', 'al mercat', 'al centre', 'al Barri Vell',
      'a la plaça', "a l'estació", "a l'oficina", 'al gimnàs', 'a la piscina', 'al parc', 'al teatre', 'al cinema', 'al museu', 'a un concert',
      'a sopar', 'a dinar', 'a esmorzar', 'a fer un cafè', 'a comprar', 'a passejar', 'a ballar', 'al partit', 'a entrenar', 'a una reunió',
      'a una festa', 'a veure la família', 'a veure els amics', 'a la perruqueria', 'a la llibreria', 'a estudiar', 'a fer encàrrecs', 'al restaurant', 'a berenar', 'a fer un vol',
    ],
  },
  es: {
    whole: [
      '¿Qué bus coges cada día?', '¿A dónde te diriges hoy?', '¿Adónde vas?', '¿Hacia dónde vamos?', '¿Cuál es tu parada?', '¿Adónde te llevamos?', '¿Cuál es tu próximo destino?', '¿De dónde sales hoy?',
      '¿Cuál es tu trayecto de cada día?', '¿Dónde has quedado?', '¿Cuál es tu línea?', '¿Hacia qué lado vas?', '¿Dónde empieza tu día?', '¿Dónde te espera el día?', '¿Qué bus no quieres perder?', '¿Dónde bajas?',
      '¿Dónde subes?', '¿Qué parada tienes más cerca?', '¿Tienes plan para hoy?', '¿Damos una vuelta por Girona?', '¿Cruzamos la ciudad?', '¿Qué camino haces hoy?', '¿Qué parada te sabes de memoria?', '¿Adónde vas al salir de casa?',
      '¿Dónde quieres estar dentro de un rato?', '¿Vas o vuelves?', '¿Cuál es tu bus de confianza?', '¿En qué parada te esperamos?', '¿Adónde te llevan hoy los planes?', '¿Qué barrio toca hoy?', '¿Qué ruta hacemos?', '¿Empezamos por tu parada?',
      '¿Adónde te gustaría ir?', '¿Qué trayecto repites más?', '¿Ya sabes adónde vas?', '¿A punto para salir?', '¿Qué bus te va mejor?', '¿Con qué línea empiezas el día?', '¿Dónde acaba tu viaje?', '¿Siguiente parada?',
    ],
    questions: ['¿Hoy vas {}?', '¿Te llevamos {}?', '¿Qué bus te lleva {}?', '¿Tienes prisa por llegar {}?', '¿Vamos {}?', '¿Cómo vas {} hoy?', '¿Toca ir {}?', '¿A qué hora vas {}?', '¿Coges el bus para ir {}?', '¿Tienes ganas de ir {}?', '¿Vas a menudo {}?', '¿Te acercamos {}?'],
    to: [
      'al trabajo', 'a casa', 'a clase', 'al instituto', 'a la universidad', 'a la escuela', 'a la biblioteca', 'al mercado', 'al centro', 'al Barri Vell',
      'a la plaza', 'a la estación', 'a la oficina', 'al gimnasio', 'a la piscina', 'al parque', 'al teatro', 'al cine', 'al museo', 'a un concierto',
      'a cenar', 'a comer', 'a desayunar', 'a tomar un café', 'a comprar', 'a pasear', 'a bailar', 'al partido', 'a entrenar', 'a una reunión',
      'a una fiesta', 'a ver a la familia', 'a ver a los amigos', 'a la peluquería', 'a la librería', 'a estudiar', 'a hacer recados', 'al restaurante', 'a merendar', 'a dar una vuelta',
    ],
  },
  en: {
    whole: [
      'Which bus do you take every day?', 'Where are you heading today?', 'Where to?', 'Which way are we going?', 'Which stop is yours?', 'Where can we take you?', 'What is your next destination?', 'Where are you leaving from?',
      'What is your daily trip?', 'Where are you meeting?', 'Which line is yours?', 'Which side of town today?', 'Where does your day start?', 'Where is the day taking you?', 'Which bus can you not miss?', 'Where do you get off?',
      'Where do you get on?', 'Which stop is closest to you?', 'Any plans for today?', 'A ride around Girona?', 'Shall we cross the city?', 'Which way do you go today?', 'Which stop do you know by heart?', 'Where do you go when you leave home?',
      'Where do you want to be in a while?', 'Going or coming back?', 'Which bus do you count on?', 'Which stop shall we meet at?', 'Where do your plans take you today?', 'Which neighbourhood today?', 'Which route shall we take?', 'Shall we start with your stop?',
      'Where would you like to go?', 'Which trip do you make most?', 'Do you know where you are going?', 'Ready to go?', 'Which bus suits you best?', 'Which line starts your day?', 'Where does your trip end?', 'Next stop?',
    ],
    questions: ['Off {} today?', 'Shall we take you {}?', 'Which bus takes you {}?', 'In a hurry to get {}?', 'Shall we go {}?', 'How are you getting {} today?', 'Time to go {}?', 'What time are you going {}?', 'Taking the bus {}?', 'Do you feel like going {}?', 'Do you often go {}?', 'On your way {}?'],
    to: [
      'to work', 'home', 'to class', 'to school', 'to university', 'to a lesson', 'to the library', 'to the market', 'to the centre', 'to the old town',
      'to the square', 'to the station', 'to the office', 'to the gym', 'to the pool', 'to the park', 'to the theatre', 'to the cinema', 'to the museum', 'to a concert',
      'to dinner', 'to lunch', 'to breakfast', 'to a café', 'to the shops', 'to the riverside', 'to a dance', 'to the match', 'to training', 'to a meeting',
      'to a party', 'to see the family', 'to see friends', 'to the hairdresser', 'to the bookshop', 'to a study group', 'to a restaurant', "to a friend's place", 'to an exhibition', 'to the other side of town',
    ],
  },
};

export function welcomePhrases(language: Language): string[] {
  const { whole, questions, to } = PARTS[language];
  return [...whole, ...questions.flatMap((question) => to.map((place) => question.replace('{}', place)))];
}

/** Drawn once each time the app starts, and kept until it closes. */
const DRAW = Math.random();
export function welcomePhrase(language: Language, draw = DRAW): string {
  const phrases = welcomePhrases(language);
  return phrases[Math.floor(draw * phrases.length)];
}
