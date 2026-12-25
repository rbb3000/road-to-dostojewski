#!/usr/bin/env node
/**
 * Adds Module A family lessons for Book I after the twelve intro sessions.
 * Original wording is copied by span. Generated sentences stay Lerntext.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { attachReviewChoices } from "./review-choices.mjs";
import { attachOpeningSpans } from "./lesson-openings.mjs";
import { mergeOpeningGlossary } from "./opening-glossary.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ru = JSON.parse(readFileSync(join(root, "content/ru.json"), "utf8"));
const course = JSON.parse(readFileSync(join(root, "content/course.json"), "utf8"));
const alignment = JSON.parse(readFileSync(join(root, "content/alignment-book1.json"), "utf8"));

function para(chapter, index) {
  const found = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === chapter);
  const paragraph = found[index];
  if (!paragraph) throw new Error(`Absatz fehlt: Buch I, Kapitel ${chapter}, Nr. ${index + 1}`);
  return paragraph;
}

function span(paragraph, needle) {
  const start = paragraph.text.indexOf(needle);
  if (start < 0) throw new Error(`Stelle nicht gefunden: ${needle} in ${paragraph.id}`);
  return {
    editionId: paragraph.editionId,
    paragraphId: paragraph.id,
    start,
    end: start + needle.length,
  };
}

const HINT = "Zuerst ohne Hilfe. Danach Hilfe in der Planreihenfolge.";

const pMoney = para(1, 0);
const pSons = para(1, 1);
const pAdelaida = para(1, 2);
const pGrigori = para(2, 0);
const pMitjaMoney = para(2, 1);
const pSofya = para(3, 0);
const pGeneral = para(3, 1);
const pEfim = para(3, 2);
const pIvanCame = para(3, 3);
const pIvanDmitri = para(3, 4);
const pMediator = para(3, 5);
const pFamily = para(3, 6);
const pAges = para(4, 0);
const pLoved = para(4, 1);
const pAfterEfim = para(4, 2);
const pGraveSearch = para(4, 3);
const pGraveFound = para(4, 4);
const pFace = para(4, 5);
const pAsk = para(4, 6);
const pHooksFather = para(4, 7);
const pHooksAlesha = para(4, 8);
const pHooksReply = para(4, 9);
const pSobs = para(4, 10);
const pHealthy = para(5, 0);
const pNotDull = para(5, 1);
const pStarets = para(5, 2);
const pZosima = para(5, 3);
const pBrothers = para(5, 4);
const pMeeting = para(5, 5);
const pWorried = para(5, 6);

const agesStart = pAges.text.indexOf("Было ему тогда всего двадцать лет");
const agesEndNeedle = "двадцать восьмой).";
const agesEnd = pAges.text.indexOf(agesEndNeedle, agesStart);
if (agesStart < 0 || agesEnd < 0) throw new Error("Alterssatz in Kapitel 4 nicht gefunden.");

const spans = {
  threeSons: span(pSons, "Он был женат два раза, и у него было три сына: старший, Дмитрий Федорович, от первой супруги, а остальные два, Иван и Алексей, от второй."),
  dmitri: span(pSons, "Дмитрий"),
  firstWife: span(pSons, "первой супруги"),
  wifeWord: span(pSons, "супруги"),
  mitjaLeft: span(pAdelaida, "Наконец она бросила дом и сбежала от Федора Павловича с одним погибавшим от нищеты семинаристом-учителем, оставив Федору Павловичу на руках трехлетнего Митю."),
  mitja: span(pAdelaida, "Митю"),
  grigoriCare: span(pGrigori, "трехлетнего мальчика Митю взял на свое попечение верный слуга этого дома Григорий"),
  grigori: span(pGrigori, "Григорий"),
  sofyaNamed: span(pSofya, "Взял он эту вторую супругу свою, тоже очень молоденькую особу, Софью Ивановну"),
  sofyaSons: span(pSofya, "Родила она, однако же, Федору Павловичу двух сыновей, Ивана и Алексея"),
  ivan: span(pSofya, "Ивана"),
  alexeyAcc: span(pSofya, "Алексея"),
  nothingLeft: span(pMitjaMoney, "Митя, потеряв терпение, явился в наш городок в другой раз, чтобы совсем уж покончить дела с родителем, то вдруг оказалось, к его величайшему изумлению, что у него уже ровно нет ничего"),
  hundredThousand: span(pMoney, "у него оказалось до ста тысяч рублей чистыми деньгами"),
  dmitriCloser: span(pBrothers, "С братом Дмитрием Федоровичем он сошелся скорее и ближе"),
  generalCame: span(pGeneral, "Ровно три месяца по смерти Софьи Ивановны генеральша вдруг явилась в наш город"),
  bothChildren: span(pGeneral, "увозит обоих детей к себе"),
  thousandEach: span(pEfim, "обоим малюткам по тысяче рублей каждому"),
  efimLoved: span(pEfim, "особенно полюбил младшего из них, Алексея"),
  ivanLived: span(pIvanCame, "поселяется в доме такого отца"),
  ivanForDmitri: span(pIvanDmitri, "Иван Федорович приезжал отчасти по просьбе и по делам своего старшего брата, Дмитрия Федоровича"),
  mediator: span(pMediator, "Иван Федорович имел тогда вид посредника и примирителя между отцом и затеявшим тогда большую ссору и даже формальный иск на отца старшим братом своим, Дмитрием Федоровичем."),
  familyTogether: span(pFamily, "Семейка эта, повторяю, сошлась тогда вся вместе в первый раз в жизни"),
  monasteryYear: span(pFamily, "уже с год как проживал он тогда в нашем монастыре"),
  loved: span(pLoved, "Да и все этого юношу любили, где бы он ни появился"),
  ownChild: span(pLoved, "считали там как бы за родное дитя"),
  afterEfim: span(pAfterEfim, "Когда умер Ефим Петрович, Алеша два года еще пробыл в губернской гимназии"),
  whoseMeans: span(pAfterEfim, "никогда не заботился, на чьи средства живет"),
  graveSearch: span(pGraveSearch, "он разыскивает могилу своей матери"),
  fatherCouldNot: span(pGraveSearch, "Федор Павлович не мог указать ему, где похоронил свою вторую супругу"),
  grigoriGrave: span(pGraveFound, "Могилку «кликуши» указал наконец Алеше лакей Григорий"),
  face: span(pFace, "Я уже говорил, что он очень обрюзг"),
  monasteryAsk: span(pAsk, "Алеша вдруг объявил ему, что хочет поступить в монастырь и что монахи готовы допустить его послушником"),
  honestMonk: span(pHooksFather, "Этот старец, конечно, у них самый честный монах"),
  noHooks: span(pHooksAlesha, "Да, там нет крючьев"),
  shadowHooks: span(pHooksReply, "одни только тени крючьев"),
  sobs: span(pSobs, "И он даже расхныкался. Он был сентиментален. Он был зол и сентиментален."),
  healthy: span(pHealthy, "Алеша был в то время статный, краснощекий, со светлым взором, пышущий здоровьем девятнадцатилетний подросток"),
  notDull: span(pNotDull, "Что он не кончил курса, это была правда, но сказать, что он был туп или глуп, было бы большою несправедливостью"),
  staretsDef: span(pStarets, "Старец – это берущий вашу душу, вашу волю в свою душу и в свою волю"),
  zosimaAge: span(pZosima, "Старец Зосима был лет шестидесяти пяти"),
  cell: span(pZosima, "Алеша жил в самой келье старца"),
  meeting: span(pMeeting, "семейная сходка, всех членов этого нестройного семейства в келье старца"),
  worried: span(pWorried, "Узнав о свидании, Алеша очень смутился"),
  worryStarets: span(pWorried, "самая главная забота его была о старце"),
};

spans.ages = {
  editionId: pAges.editionId,
  paragraphId: pAges.id,
  start: agesStart,
  end: agesEnd + agesEndNeedle.length,
};

const learningTexts = [
  {
    id: "lt-a-three-sons",
    kind: "lerntext",
    text: "У Федора три сына. Дмитрий — старший сын.",
    note: "Lerntext. Vereinfachung, kein Romantext.",
  },
  {
    id: "lt-a-mother",
    kind: "lerntext",
    text: "Аделаида — мать Дмитрия. Софья — мать Ивана и Алексея.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-house",
    kind: "lerntext",
    text: "У Григория есть изба. У Мити нет своего дома.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-ages",
    kind: "lerntext",
    text: "Алексею двадцать лет. Ивану двадцать четыре года. Дмитрию двадцать восемь лет.",
    note: "Lerntext. Die Altersangaben folgen dem Kapitelanfang. Im Original steht двадцать восьмой, nicht двадцать восемь лет.",
  },
  {
    id: "lt-a-money",
    kind: "lerntext",
    text: "У Федора есть деньги. У Мити нет имения.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-1",
    kind: "lerntext",
    text: "Иван — брат Алексея. Они сыновья Софьи.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-2",
    kind: "lerntext",
    text: "Дмитрий — сын Аделаиды. Федор — его отец.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-3",
    kind: "lerntext",
    text: "Софья — мать Дмитрия.",
    note: "Lerntext. Kein Romantext. Diese Angabe widerspricht dem Roman.",
  },
  {
    id: "lt-a-proof-4",
    kind: "lerntext",
    text: "У Алексея есть братья. Матери у него нет.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-a-proof-5",
    kind: "lerntext",
    text: "Григорий — слуга. Он не отец Мити.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-b1-general",
    kind: "lerntext",
    text: "Генеральша берет Ивана и Алексея к себе.",
    note: "Lerntext. Vereinfachung, kein Romantext.",
  },
  {
    id: "lt-b1-grave",
    kind: "lerntext",
    text: "Алеша ищет могилу матери. Григорий показывает ее.",
    note: "Lerntext. Kein Romantext.",
  },
  {
    id: "lt-b1-cell",
    kind: "lerntext",
    text: "Семья встречается в келье старца.",
    note: "Lerntext. Kein Romantext.",
  },
];

function closing(fields) {
  return { hintLevel: HINT, ...fields };
}

const sessions = [
  {
    day: 13,
    module: "A",
    title: "три сына",
    letters: [],
    introduce: [],
    forms: ["у", "было", "сына", "старший", "супруги"],
    sourceSpans: [spans.threeSons],
    learningTextId: "lt-a-three-sons",
    sceneId: "b1c1-sons",
    closing: closing({
      kind: "mark",
      status: "ready",
      promptDe: "Markiere den ältesten Sohn und das Wort für die Ehefrau in «от первой супруги».",
      markParagraphId: pSons.id,
      markText: "Он был женат два раза, и у него было три сына: старший, Дмитрий Федорович, от первой супруги, а остальные два, Иван и Алексей, от второй.",
      targets: ["Дмитрий", "супруги"],
      answer: "Дмитрий|супруги",
      evidence: [spans.dmitri, spans.firstWife, spans.wifeWord],
      explanationDe: "Дмитрий ist der älteste Sohn, от первой супруги. Иван und Алексей stammen von der zweiten Frau. у него было heißt: er hatte.",
    }),
  },
  {
    day: 14,
    module: "A",
    title: "Митя bleibt zurück",
    letters: [],
    introduce: [],
    forms: ["трехлетнего", "Митю"],
    sourceSpans: [spans.mitjaLeft],
    learningTextId: "lt-a-mother",
    sceneId: "b1c1-adelaida",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wen lässt sie bei Федор Павлович zurück?",
      choices: ["den dreijährigen Mitja", "Iwan und Alexej", "Grigori"],
      answer: "den dreijährigen Mitja",
      evidence: [spans.mitjaLeft, spans.mitja],
      explanationDe: "трехлетнего Митю: der dreijährige Mitja. Das ist die Kurzform von Дмитрий. она meint hier die Frau, die das Haus verlässt.",
    }),
  },
  {
    day: 15,
    module: "A",
    title: "Григорий und das Kind",
    letters: [],
    introduce: [],
    forms: ["слуга", "попечение"],
    sourceSpans: [spans.grigoriCare],
    sceneId: "b1c2-grigori",
    closing: closing({
      kind: "mark",
      status: "ready",
      promptDe: "Markiere, wer den dreijährigen Mitja in seine Obhut nahm.",
      markParagraphId: pGrigori.id,
      markText: "трехлетнего мальчика Митю взял на свое попечение верный слуга этого дома Григорий",
      targets: ["Григорий"],
      answer: "Григорий",
      evidence: [spans.grigori],
      explanationDe: "Григорий ist der Diener. Er ist nicht der Vater. Der Vater hatte das Kind vergessen.",
    }),
  },
  {
    day: 16,
    module: "A",
    title: "Иван und Алексей",
    letters: [],
    introduce: [],
    forms: ["родила", "сыновей", "второй"],
    sourceSpans: [spans.sofyaNamed, spans.sofyaSons],
    learningTextId: "lt-a-mother",
    sceneId: "b1c3-sofya",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wessen Söhne sind Иван und Алексей laut dieser Stelle?",
      choices: ["Söhne von Sofja und Fjodor", "Söhne von Adelaida", "Söhne von Grigori"],
      answer: "Söhne von Sofja und Fjodor",
      evidence: [spans.sofyaNamed, spans.sofyaSons, spans.ivan, spans.alexeyAcc],
      explanationDe: "Die erste Stelle nennt Софью Ивановну als zweite Frau. Родила она ... Федору Павловичу двух сыновей, Ивана и Алексея. она ist Sofja.",
    }),
  },
  {
    day: 17,
    module: "A",
    title: "Alter der Brüder",
    letters: [],
    introduce: [],
    forms: ["лет", "год", "двадцать"],
    sourceSpans: [spans.ages],
    learningTextId: "lt-a-ages",
    sceneId: "b1c4-ages",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "In welchem Lebensjahr steht Дмитрий laut dieser Stelle?",
      choices: ["im 28.", "im 24.", "im 20."],
      answer: "im 28.",
      evidence: [spans.ages],
      explanationDe: "Алексей ist zwanzig, Иван im vierundzwanzigsten Jahr, Дмитрий im achtundzwanzigsten. двадцать восьмой ist eine Ordnungszahl, keine Kardinalzahl.",
    }),
  },
  {
    day: 18,
    module: "A",
    title: "Besitz und нет",
    letters: [],
    introduce: [],
    forms: ["есть", "нет", "оказалось"],
    sourceSpans: [spans.hundredThousand, spans.nothingLeft],
    learningTextId: "lt-a-money",
    sceneId: "b1c2-property",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Was sagt die zweite Stelle über Mitjas Vermögen?",
      choices: ["Er hat gar nichts mehr", "Er hat hunderttausend Rubel", "Er hat das Haus der Mutter"],
      answer: "Er hat gar nichts mehr",
      evidence: [spans.nothingLeft, spans.hundredThousand],
      explanationDe: "Die zweite Stelle nennt Митя und sagt: у него уже ровно нет ничего. нет ничего heißt: es ist nichts da. Die erste Stelle sagt, dass Fjodor bei seinem Tod Geld hatte.",
    }),
  },
  {
    day: 19,
    module: "A",
    title: "Familienverhältnisse",
    letters: [],
    introduce: [],
    sourceSpans: [spans.threeSons, spans.sofyaSons, spans.grigoriCare, spans.dmitriCloser],
    learningTextIds: ["lt-a-proof-1", "lt-a-proof-2", "lt-a-proof-3", "lt-a-proof-4", "lt-a-proof-5"],
    sceneId: "b1-family-check",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Lies die fünf Lerntexte. Welcher widerspricht den Familienverhältnissen im Roman?",
      choices: [
        "Sofja ist die Mutter Dmitris",
        "Iwan und Alexej sind Söhne Sofjas",
        "Dmitri ist Sohn Adelaidas",
      ],
      answer: "Sofja ist die Mutter Dmitris",
      evidence: [spans.threeSons, spans.sofyaSons],
      explanationDe: "Die Lerntexte sind keine Romanstellen. Im Original stammt Дмитрий von der ersten Frau, Иван und Алексей von der zweiten, also von Sofja. Sofja ist nicht die Mutter Dmitris.",
    }),
  },
  {
    day: 20,
    module: "A",
    title: "Генеральша holt die Kinder",
    letters: [],
    introduce: [],
    forms: ["генеральша", "детей"],
    sourceSpans: [spans.generalCame, spans.bothChildren],
    learningTextId: "lt-b1-general",
    sceneId: "b1c3-general",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wen nimmt die Generalin laut der zweiten Stelle mit?",
      choices: ["beide Kinder", "nur Mitja", "nur Grigori"],
      answer: "beide Kinder",
      evidence: [spans.bothChildren, spans.generalCame],
      explanationDe: "увозит обоих детей к себе: sie nimmt beide Kinder mit. Die erste Stelle nennt den Zeitpunkt: drei Monate nach Sofjas Tod.",
    }),
  },
  {
    day: 21,
    module: "A",
    title: "Ефим Петрович",
    letters: [],
    introduce: [],
    forms: ["тысяче", "младшего"],
    sourceSpans: [spans.thousandEach, spans.efimLoved],
    sceneId: "b1c3-efim",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wen liebte Ефим Петрович besonders?",
      choices: ["Alexej", "Iwan", "Mitja"],
      answer: "Alexej",
      evidence: [spans.efimLoved, spans.thousandEach],
      explanationDe: "особенно полюбил младшего из них, Алексея. Die erste Stelle nennt je tausend Rubel für die beiden Kleinen.",
    }),
  },
  {
    day: 22,
    module: "A",
    title: "Иван beim Vater",
    letters: [],
    introduce: [],
    forms: ["поселяется", "просьбе"],
    sourceSpans: [spans.ivanLived, spans.ivanForDmitri],
    sceneId: "b1c3-ivan",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Weshalb kam Иван laut der zweiten Stelle?",
      choices: ["auf Bitten und in Angelegenheiten Dmitris", "um Geld vom Vater zu holen", "um Mönch zu werden"],
      answer: "auf Bitten und in Angelegenheiten Dmitris",
      evidence: [spans.ivanForDmitri, spans.ivanLived],
      explanationDe: "по просьбе и по делам своего старшего брата, Дмитрия Федоровича. Die erste Stelle sagt nur, dass er im Haus des Vaters wohnt.",
    }),
  },
  {
    day: 23,
    module: "A",
    title: "Familie und Kloster",
    letters: [],
    introduce: [],
    forms: ["посредника", "монастыре"],
    sourceSpans: [spans.mediator, spans.familyTogether, spans.monasteryYear],
    sceneId: "b1c3-family",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wo lebte Алексей laut der letzten Stelle schon seit etwa einem Jahr?",
      choices: ["im Kloster", "bei Jefim", "bei Dmitri"],
      answer: "im Kloster",
      evidence: [spans.monasteryYear, spans.familyTogether, spans.mediator],
      explanationDe: "проживал он тогда в нашем монастыре. Die Familie war damals zum ersten Mal zusammen. Иван wirkte als Vermittler zwischen Vater und Дмитрий.",
    }),
  },
  {
    day: 24,
    module: "A",
    title: "Alle liebten Алешу",
    letters: [],
    introduce: [],
    forms: ["любили", "родное"],
    sourceSpans: [spans.loved, spans.ownChild],
    sceneId: "b1c4-loved",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wie galt Алеша im Haus des Wohltäters?",
      choices: ["wie ein eigenes Kind", "wie ein Diener", "wie ein Fremder"],
      answer: "wie ein eigenes Kind",
      evidence: [spans.ownChild, spans.loved],
      explanationDe: "считали там как бы за родное дитя. Die erste Stelle sagt, dass alle diesen Jüngling liebten.",
    }),
  },
  {
    day: 25,
    module: "A",
    title: "Nach Ефим Петрович",
    letters: [],
    introduce: [],
    forms: ["средства", "заботился"],
    sourceSpans: [spans.afterEfim, spans.whoseMeans],
    sceneId: "b1c4-after-efim",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Worüber kümmerte sich Алеша laut der zweiten Stelle nie?",
      choices: ["auf wessen Kosten er lebte", "ob Iwan studierte", "wo Mitja wohnte"],
      answer: "auf wessen Kosten er lebte",
      evidence: [spans.whoseMeans, spans.afterEfim],
      explanationDe: "никогда не заботился, на чьи средства живет. Nach Jefims Tod blieb Aljoscha noch zwei Jahre auf dem Gymnasium.",
    }),
  },
  {
    day: 26,
    module: "A",
    title: "Grab der Mutter",
    letters: [],
    introduce: [],
    forms: ["могилу", "кладбище"],
    sourceSpans: [spans.graveSearch, spans.fatherCouldNot, spans.grigoriGrave],
    learningTextId: "lt-b1-grave",
    sceneId: "b1c4-grave",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wer zeigte Алеша das Grab der Mutter?",
      choices: ["Grigori", "Fjodor", "Iwan"],
      answer: "Grigori",
      evidence: [spans.grigoriGrave, spans.graveSearch, spans.fatherCouldNot],
      explanationDe: "Могилку указал ... лакей Григорий. Федор Павлович konnte das Grab nicht zeigen. Алеша suchte могилу своей матери.",
    }),
  },
  {
    day: 27,
    module: "A",
    title: "Wunsch ins Kloster",
    letters: [],
    introduce: [],
    forms: ["монастырь", "послушником"],
    sourceSpans: [spans.face, spans.monasteryAsk],
    sceneId: "b1c4-ask",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Was will Алеша laut der zweiten Stelle?",
      choices: ["ins Kloster eintreten", "nach Italien fahren", "das Gymnasium beenden"],
      answer: "ins Kloster eintreten",
      evidence: [spans.monasteryAsk, spans.face],
      explanationDe: "хочет поступить в монастырь ... допустить его послушником. Die erste Stelle beschreibt nur das aufgedunsene Gesicht des Vaters.",
    }),
  },
  {
    day: 28,
    module: "A",
    title: "крючья",
    letters: [],
    introduce: [],
    forms: ["крючьев", "старец"],
    sourceSpans: [spans.honestMonk, spans.noHooks, spans.shadowHooks, spans.sobs],
    sceneId: "b1c4-hooks",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Was sagt Алеша über die крючья?",
      choices: ["Dort gibt es keine", "Dort gibt es welche", "Er weiß es nicht"],
      answer: "Dort gibt es keine",
      evidence: [spans.noHooks, spans.shadowHooks],
      explanationDe: "Да, там нет крючьев. нет verneint. Der Vater spricht danach von Schatten der Haken.",
    }),
  },
  {
    day: 29,
    module: "A",
    title: "Алеша nicht kränklich",
    letters: [],
    introduce: [],
    forms: ["девятнадцатилетний", "курса"],
    sourceSpans: [spans.healthy, spans.notDull],
    sceneId: "b1c5-alesha",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wie alt ist Алеша laut der ersten Stelle?",
      choices: ["19", "20", "28"],
      answer: "19",
      evidence: [spans.healthy, spans.notDull],
      explanationDe: "девятнадцатилетний heißt neunzehnjährig. Die zweite Stelle sagt, dass er den Kurs nicht beendet hatte, aber nicht dumm war. Die Altersangabe folgt dieser Stelle, nicht dem Kapitelanfang von Kapitel 4.",
    }),
  },
  {
    day: 30,
    module: "A",
    title: "Старец Зосима",
    letters: [],
    introduce: [],
    forms: ["старец", "келье"],
    sourceSpans: [spans.staretsDef, spans.zosimaAge, spans.cell],
    sceneId: "b1c5-zosima",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wie alt war Зосима laut der zweiten Stelle ungefähr?",
      choices: ["65", "19", "28"],
      answer: "65",
      evidence: [spans.zosimaAge, spans.cell, spans.staretsDef],
      explanationDe: "лет шестидесяти пяти heißt ungefähr fünfundsechzig. Алеша lebte in der Zelle des Starez. Ein Starez nimmt Seele und Willen des anderen auf.",
    }),
  },
  {
    day: 31,
    module: "A",
    title: "Семейная сходка",
    letters: [],
    introduce: [],
    forms: ["сходка", "келье"],
    sourceSpans: [spans.meeting, spans.worried, spans.worryStarets],
    learningTextId: "lt-b1-cell",
    sceneId: "b1c5-meeting",
    closing: closing({
      kind: "select",
      status: "ready",
      promptDe: "Wo sollte die Familie laut der ersten Stelle zusammenkommen?",
      choices: ["in der Zelle des Starez", "im Haus Dmitris", "auf dem Friedhof"],
      answer: "in der Zelle des Starez",
      evidence: [spans.meeting, spans.worried, spans.worryStarets],
      explanationDe: "семейная сходка ... в келье старца. Алеша war bestürzt. Seine größte Sorge galt dem Starez.",
    }),
  },
];

const reviewByDay = {
  13: [{
    prompt: "Он был женат два раза, и у него было три сына: старший, Дмитрий Федорович, от первой супруги, а остальные два, Иван и Алексей, от второй.",
    answer: "drei Söhne, Dmitri von der ersten Frau",
  }],
  14: [{ prompt: "оставив Федору Павловичу на руках трехлетнего Митю", answer: "Mitja bleibt beim Vater zurück" }],
  15: [{ prompt: "Григорий", answer: "Diener, der Mitja aufnahm" }],
  16: [
    { prompt: "Софью", answer: "Vorname" },
    { prompt: "Ивановну", answer: "Vatersname" },
    { prompt: "Ивана и Алексея", answer: "die beiden jüngeren Söhne" },
  ],
  17: [{ prompt: "двадцать восьмой", answer: "achtundzwanzigstes Lebensjahr" }],
  18: [
    { prompt: "до ста тысяч рублей", answer: "etwa hunderttausend Rubel" },
    { prompt: "нет ничего", answer: "gar nichts mehr" },
  ],
  19: [
    { prompt: "Дмитрий", answer: "Vorname" },
    { prompt: "Федорович", answer: "Vatersname" },
    { prompt: "Ивана и Алексея", answer: "die beiden jüngeren Söhne" },
    { prompt: "Григорий", answer: "Diener, der Mitja aufnahm" },
  ],
  20: [
    { prompt: "генеральша вдруг явилась в наш город", answer: "die Generalin kam in die Stadt" },
    { prompt: "увозит обоих детей к себе", answer: "beide Kinder werden mitgenommen" },
  ],
  21: [
    { prompt: "по тысяче рублей каждому", answer: "je tausend Rubel" },
    { prompt: "Алексея", answer: "Vorname" },
  ],
  22: [
    { prompt: "поселяется в доме такого отца", answer: "wohnt im Haus des Vaters" },
    { prompt: "по делам своего старшего брата", answer: "in Angelegenheiten des ältesten Bruders" },
  ],
  23: [
    { prompt: "вид посредника и примирителя", answer: "Vermittler zwischen Vater und Bruder" },
    { prompt: "в первый раз в жизни", answer: "zum ersten Mal zusammen" },
    { prompt: "в нашем монастыре", answer: "im Kloster" },
  ],
  24: [
    { prompt: "все этого юношу любили", answer: "alle liebten den Jüngling" },
    { prompt: "как бы за родное дитя", answer: "wie ein eigenes Kind" },
  ],
  25: [
    { prompt: "два года еще пробыл в губернской гимназии", answer: "blieb zwei Jahre am Gymnasium" },
    { prompt: "на чьи средства живет", answer: "auf wessen Kosten er lebte" },
  ],
  26: [
    { prompt: "могилу своей матери", answer: "das Grab der Mutter" },
    { prompt: "Федор", answer: "Vorname" },
    { prompt: "Павлович", answer: "Vatersname" },
    { prompt: "лакей Григорий", answer: "der Diener zeigte das Grab" },
  ],
  27: [
    { prompt: "он очень обрюзг", answer: "das Gesicht war aufgedunsen" },
    { prompt: "поступить в монастырь", answer: "ins Kloster eintreten" },
  ],
  28: [
    { prompt: "самый честный монах", answer: "der ehrlichste Mönch" },
    { prompt: "там нет крючьев", answer: "dort gibt es keine Haken" },
    { prompt: "тени крючьев", answer: "Schatten der Haken" },
    { prompt: "Он был зол и сентиментален", answer: "böse und sentimental" },
  ],
  29: [
    { prompt: "девятнадцатилетний подросток", answer: "neunzehnjährig" },
    { prompt: "не кончил курса", answer: "hat den Kurs nicht beendet" },
  ],
  30: [
    { prompt: "берущий вашу душу", answer: "nimmt die Seele auf" },
    { prompt: "лет шестидесяти пяти", answer: "ungefähr fünfundsechzig" },
    { prompt: "в самой келье старца", answer: "in der Zelle des Starez" },
  ],
  31: [
    { prompt: "в келье старца", answer: "in der Zelle des Starez" },
    { prompt: "Алеша очень смутился", answer: "Aljoscha wurde bestürzt" },
    { prompt: "забота его была о старце", answer: "Sorge um den Starez" },
  ],
};

for (const session of sessions) {
  session.reviewItems = attachReviewChoices(session.day, reviewByDay[session.day]);
  if (!session.reviewItems?.length) throw new Error(`Wiederholung fehlt: Tag ${session.day}`);
}

const glossaryAdd = {
  у: { lemma: "у", meaning: "bei; у него было: er hatte", pos: "Präposition" },
  него: { lemma: "он", meaning: "ihm / ihn, nach у", pos: "Pronomen" },
  было: { lemma: "быть", meaning: "war / es gab", pos: "Verb" },
  сына: { lemma: "сын", meaning: "Sohnes / Sohn, hier nach три", pos: "Nomen" },
  сыновей: { lemma: "сын", meaning: "Söhne", pos: "Nomen" },
  старший: { lemma: "старший", meaning: "ältester", pos: "Adjektiv" },
  супруги: { lemma: "супруга", meaning: "Ehefrau, Genitiv", pos: "Nomen" },
  супруга: { lemma: "супруга", meaning: "Ehefrau", pos: "Nomen" },
  супругу: { lemma: "супруга", meaning: "Ehefrau, Wenfall", pos: "Nomen" },
  первой: { lemma: "первый", meaning: "ersten", pos: "Zahlwort" },
  второй: { lemma: "второй", meaning: "zweiten", pos: "Zahlwort" },
  вторую: { lemma: "второй", meaning: "zweite, Wenfall", pos: "Zahlwort" },
  остальные: { lemma: "остальной", meaning: "die übrigen", pos: "Adjektiv" },
  женат: { lemma: "женатый", meaning: "verheiratet, männlich", pos: "Adjektiv" },
  раза: { lemma: "раз", meaning: "Male", pos: "Nomen" },
  дмитрий: { lemma: "Дмитрий", meaning: "Vorname", pos: "Name" },
  федорович: { lemma: "Федорович", meaning: "Vatersname: Sohn des Федор", pos: "Name" },
  федоровича: { lemma: "Федорович", meaning: "Vatersname, gebeugte Form", pos: "Name" },
  митю: { lemma: "Митя", meaning: "Kurzform von Дмитрий, Wenfall", pos: "Name" },
  митя: { lemma: "Митя", meaning: "Kurzform von Дмитрий", pos: "Name" },
  трехлетнего: { lemma: "трехлетний", meaning: "dreijährigen", pos: "Adjektiv" },
  мальчика: { lemma: "мальчик", meaning: "Jungen", pos: "Nomen" },
  григорий: { lemma: "Григорий", meaning: "Diener im Haus", pos: "Name" },
  слуга: { lemma: "слуга", meaning: "Diener", pos: "Nomen" },
  лакей: { lemma: "лакей", meaning: "Diener", pos: "Nomen" },
  попечение: { lemma: "попечение", meaning: "Obhut", pos: "Nomen" },
  родила: { lemma: "родить", meaning: "gebar", pos: "Verb" },
  ивана: { lemma: "Иван", meaning: "Iwan, Wenfall", pos: "Name" },
  алексея: { lemma: "Алексей", meaning: "Alexej, Wenfall oder Zugehörigkeit", pos: "Name" },
  лет: { lemma: "год", meaning: "Jahre, Altersangabe", pos: "Nomen" },
  год: { lemma: "год", meaning: "Jahr", pos: "Nomen" },
  двадцать: { lemma: "двадцать", meaning: "zwanzig", pos: "Zahlwort" },
  четвертый: { lemma: "четвертый", meaning: "vierter", pos: "Zahlwort" },
  восьмой: { lemma: "восьмой", meaning: "achter", pos: "Zahlwort" },
  нет: { lemma: "нет", meaning: "es gibt nicht / kein", pos: "Partikel" },
  ничего: { lemma: "ничто", meaning: "nichts", pos: "Pronomen" },
  есть: { lemma: "есть", meaning: "es gibt / ist vorhanden", pos: "Verb" },
  оказалось: { lemma: "оказаться", meaning: "es stellte sich heraus / es fanden sich", pos: "Verb" },
  тысяч: { lemma: "тысяча", meaning: "tausend", pos: "Zahlwort" },
  тысяче: { lemma: "тысяча", meaning: "tausend, Form nach по", pos: "Zahlwort" },
  рублей: { lemma: "рубль", meaning: "Rubel", pos: "Nomen" },
  братом: { lemma: "брат", meaning: "Bruder, Form nach с", pos: "Nomen" },
  сошелся: { lemma: "сойтись", meaning: "kam näher / fand Anschluss", pos: "Verb" },
  аделаида: { lemma: "Аделаида", meaning: "erste Frau von Fjodor", pos: "Name" },
  софья: { lemma: "Софья", meaning: "zweite Frau von Fjodor", pos: "Name" },
  софьи: { lemma: "Софья", meaning: "Sofja, Zugehörigkeit", pos: "Name" },
  софью: { lemma: "Софья", meaning: "Sofja, Wenfall", pos: "Name" },
  ивановну: { lemma: "Ивановна", meaning: "Vatersname, weiblich, Wenfall", pos: "Name" },
  генеральша: { lemma: "генеральша", meaning: "Generalin, hier die Wohltäterin Sofjas", pos: "Nomen" },
  детей: { lemma: "дети", meaning: "Kinder", pos: "Nomen" },
  обоих: { lemma: "оба", meaning: "beide", pos: "Zahlwort" },
  младшего: { lemma: "младший", meaning: "jüngeren", pos: "Adjektiv" },
  поселяется: { lemma: "поселяться", meaning: "lässt sich nieder / wohnt", pos: "Verb" },
  просьбе: { lemma: "просьба", meaning: "Bitte", pos: "Nomen" },
  посредника: { lemma: "посредник", meaning: "Vermittler", pos: "Nomen" },
  монастыре: { lemma: "монастырь", meaning: "Kloster, Ortsform", pos: "Nomen" },
  монастырь: { lemma: "монастырь", meaning: "Kloster", pos: "Nomen" },
  любили: { lemma: "любить", meaning: "liebten", pos: "Verb" },
  родное: { lemma: "родной", meaning: "eigenes / verwandtes", pos: "Adjektiv" },
  дитя: { lemma: "дитя", meaning: "Kind", pos: "Nomen" },
  средства: { lemma: "средство", meaning: "Mittel; на чьи средства: auf wessen Kosten", pos: "Nomen" },
  заботился: { lemma: "заботиться", meaning: "kümmerte sich", pos: "Verb" },
  могилу: { lemma: "могила", meaning: "Grab, Wenfall", pos: "Nomen" },
  могилку: { lemma: "могилка", meaning: "kleines Grab", pos: "Nomen" },
  кладбище: { lemma: "кладбище", meaning: "Friedhof", pos: "Nomen" },
  послушником: { lemma: "послушник", meaning: "Novize, Form nach допустить", pos: "Nomen" },
  крючьев: { lemma: "крюк", meaning: "Haken, Mehrzahl Genitiv", pos: "Nomen" },
  старец: { lemma: "старец", meaning: "Starez, geistlicher Vater im Kloster", pos: "Nomen" },
  старца: { lemma: "старец", meaning: "Starez, Zugehörigkeit oder Wenfall", pos: "Nomen" },
  девятнадцатилетний: { lemma: "девятнадцатилетний", meaning: "neunzehnjährig", pos: "Adjektiv" },
  курса: { lemma: "курс", meaning: "Kurs / Lehrgang", pos: "Nomen" },
  шестидесяти: { lemma: "шестьдесят", meaning: "sechzig", pos: "Zahlwort" },
  пяти: { lemma: "пять", meaning: "fünf", pos: "Zahlwort" },
  келье: { lemma: "келья", meaning: "Zelle, Ortsform", pos: "Nomen" },
  сходка: { lemma: "сходка", meaning: "Zusammenkunft", pos: "Nomen" },
  смутился: { lemma: "смутиться", meaning: "wurde bestürzt", pos: "Verb" },
  зосима: { lemma: "Зосима", meaning: "Starez im Kloster", pos: "Name" },
  ефим: { lemma: "Ефим", meaning: "Vorname des Wohltäters", pos: "Name" },
};

const figuresAdd = [
  { id: "adelaida", name: "Аделаида Ивановна Миусова", forms: ["Аделаида", "Аделаиды"], note: "Erste Frau. Mutter von Дмитрий." },
  { id: "sofya", name: "Софья Ивановна", forms: ["Софья", "Софьи", "Софью"], note: "Zweite Frau. Mutter von Иван und Алексей." },
  { id: "grigori", name: "Григорий", forms: ["Григорий"], note: "Diener. Nahm den kleinen Mitja auf und zeigte später das Grab." },
  { id: "mitja", name: "Митя", forms: ["Митя", "Митю", "Дмитрий"], note: "Kurzform von Дмитрий in Buch I." },
  { id: "efim", name: "Ефим Петрович Поленов", forms: ["Ефим", "Ефим Петрович"], note: "Wohltäter. Nahm Иван und Алексей auf." },
  { id: "zosima", name: "Зосима", forms: ["Зосима"], note: "Starez im Kloster. Алеша lebte in seiner Zelle." },
];

const intro = course.sessions.filter((session) => session.day <= 12);
if (intro.length !== 12) throw new Error("Die zwölf Einstiegssitzungen fehlen.");
attachOpeningSpans(intro, ru);
attachOpeningSpans(sessions, ru);

const existingLearning = course.learningTexts.filter((item) => !item.id.startsWith("lt-a-") && !item.id.startsWith("lt-b1-"));
const addedFigureIds = new Set(figuresAdd.map((item) => item.id));
const nextCourse = {
  ...course,
  courseVersion: 5,
  learningTexts: [...existingLearning, ...learningTexts],
  glossary: mergeOpeningGlossary({ ...course.glossary, ...glossaryAdd }),
  sessions: [...intro, ...sessions],
  figures: [
    ...course.figures.filter((figure) => !addedFigureIds.has(figure.id)),
    ...figuresAdd,
  ],
};

writeFileSync(join(root, "content/course.json"), JSON.stringify(nextCourse, null, 2));

const usedParagraphs = new Set(
  nextCourse.sessions.flatMap((session) => session.sourceSpans.map((item) => item.paragraphId)),
);
const laterExercises = nextCourse.sessions
  .filter((session) => session.day > 12)
  .map((session) => ({
    day: session.day,
    title: session.title,
    status: session.closing.status || "review",
  }));
const unchecked = laterExercises.filter((exercise) => exercise.status !== "ready");

const chapters = [1, 2, 3, 4, 5].map((chapter) => {
  const ruParas = ru.paragraphs.filter((p) => p.book === 1 && p.chapter === chapter);
  const chapterPassages = alignment.passages.filter((passage) => passage.chapter === chapter);
  const openAlignments = chapterPassages
    .filter((passage) => passage.alignment !== "verified")
    .map((passage) => ({
      id: passage.id,
      ru: passage.ru[0].paragraphId,
      alignment: passage.alignment,
      deCount: passage.de.length,
    }));
  const uncovered = ruParas.filter((paragraph) => !usedParagraphs.has(paragraph.id)).map((paragraph) => paragraph.id);
  return {
    chapter,
    ruParagraphs: ruParas.length,
    alignedContext: chapterPassages.filter((passage) => passage.alignment === "context").length,
    alignedMissing: chapterPassages.filter((passage) => passage.alignment === "missing").length,
    openAlignments,
    uncheckedExercises: unchecked.filter((exercise) => {
      const session = nextCourse.sessions.find((item) => item.day === exercise.day);
      return session?.sourceSpans.some((item) => ruParas.some((paragraph) => paragraph.id === item.paragraphId));
    }),
    uncoveredParagraphs: uncovered,
    readableInRoman: true,
  };
});

const report = {
  scope: "book-1",
  note: "Offen heißt: deutsche Zuordnung nur als Kontext, nicht wortgenau geprüft. Ungeprüft heißt: Aufgabe noch nicht gegen den Text abgenommen. Nicht erfasst heißt: russischer Absatz in keiner Lektion als Quelle.",
  book2Started: false,
  chapters,
  totals: {
    ruParagraphs: chapters.reduce((sum, chapter) => sum + chapter.ruParagraphs, 0),
    openAlignments: chapters.reduce((sum, chapter) => sum + chapter.openAlignments.length, 0),
    missingAlignments: chapters.reduce((sum, chapter) => sum + chapter.alignedMissing, 0),
    uncheckedExercises: unchecked.length,
    uncoveredParagraphs: chapters.reduce((sum, chapter) => sum + chapter.uncoveredParagraphs.length, 0),
  },
};

writeFileSync(join(root, "content/book1-coverage.json"), JSON.stringify(report, null, 2));
const md = [
  "# Buch I: Zuordnung und Lektionen",
  "",
  "Russische Absätze sind maßgeblich. Deutsche Stellen sind nur Kontext.",
  "",
  `| Kapitel | Russische Absätze | Offene Zuordnung | Fehlend | Ungeprüfte Aufgaben | Nicht in Lektionen |`,
  `|---|---:|---:|---:|---:|---:|`,
  ...chapters.map(
    (chapter) =>
      `| ${chapter.chapter} | ${chapter.ruParagraphs} | ${chapter.openAlignments.length} | ${chapter.alignedMissing} | ${chapter.uncheckedExercises.length} | ${chapter.uncoveredParagraphs.length} |`,
  ),
  "",
  "## Offene Zuordnungen",
  "",
  ...chapters.flatMap((chapter) =>
    chapter.openAlignments.map(
      (item) => `- Kapitel ${chapter.chapter}: ${item.id} (${item.alignment}, deutsche Absätze: ${item.deCount})`,
    ),
  ),
  "",
  "## Ungeprüfte Aufgaben",
  "",
  ...(unchecked.length
    ? unchecked.map((item) => `- Tag ${item.day}: ${item.title} (${item.status})`)
    : ["- keine"]),
  "",
  "## Russische Absätze noch nicht in einer Lektion",
  "",
  ...chapters.flatMap((chapter) =>
    chapter.uncoveredParagraphs.length
      ? chapter.uncoveredParagraphs.map((id) => `- Kapitel ${chapter.chapter}: ${id}`)
      : [`- Kapitel ${chapter.chapter}: keine`],
  ),
  "",
  "Alle Kapitel von Buch I sind in Roman lesbar. Buch II ist nicht begonnen.",
  "",
].join("\n");
writeFileSync(join(root, "content/book1-coverage.md"), md);

console.log(`Modul A ergänzt: ${sessions.length} Sitzungen. Kurs gesamt: ${nextCourse.sessions.length}.`);
console.log(
  `Bericht: offen ${report.totals.openAlignments}, ungeprüft ${report.totals.uncheckedExercises}, nicht in Lektionen ${report.totals.uncoveredParagraphs}.`,
);
