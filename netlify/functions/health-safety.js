// Conservative Italian health-safety vocabulary for GYAIM.
// This is a safety screen, NOT a diagnostic engine or a complete medical database.
// Keep checks local/server-side; never send health text to a third-party terminology API.
const TERMS = [
  // Metabolic/endocrine
  "diabet","insulin","ipoglicem","iperglicem","obes","sovrappes","tiroid","ipotiroid","ipertiroid","sindrome metabolica","ovaio policistico",
  // Cardiovascular / respiratory
  "ipertension","pressione alta","ipotension","cardiopat","infarto","angina","aritmi","fibrillaz","scompenso cardiaco","ictus","aneurisma","trombosi","embolia","pacemaker","defibrillatore","asma","bpco","bronchite cronica","enfisema","fibrosi polmonare","apnee notturne",
  // Neurological / mental health
  "epiless","parkinson","sclerosi multipla","neuropat","neuropatia","alzheimer","demenza","emicran","vertigini","sveniment","sincope","paralisi","parapleg","tetrapleg","emipleg","lesione midollare","disturbo neurologico",
  // Musculoskeletal / pain / injuries
  "artrit","artros","osteopor","osteopen","ernia","discopat","sciatalg","lombalg","cervicalg","scoliosi","fibromialg","tendinit","borsit","lesione","strappo muscolare","stiramento","frattura","distorsione","lussazione","menisco","legamento","crociato","protesi","dolore cronico","dolore persistente",
  // Cancer / blood / immune / kidney / liver / digestive
  "tumor","cancro","neoplas","chemioterap","radioterap","leucem","linfom","anemia","emofilia","coagulopatia","immunodefic","lupus","artrite reumatoide","trapiant","insufficienza renale","dialisi","epatite","cirrosi","morbo di crohn","rettocolite","colite ulcerosa","celiachia",
  // Reproductive / pregnancy
  "gravid","post parto","puerper","endometriosi","menopausa complicata",
  // Disability / limb / surgery / general
  "amputat","amputazion","arto mancante","senza piede","senza gamba","senza braccio","manca il piede","manca la gamba","manca il braccio","disabil","sedia a rotelle","carrozzina","stomia","tracheostomia","intervento chirurg","operazione recente","convalescenza","riabilitazione post","malattia cronica","patologia","condizione medica","problema di salute","certificato medico","limitazione medica"
];
const PHRASES = [
  /\\b(?:ho|soffro di|mi hanno diagnosticato|convivo con|sono affetto da|sono affetta da|sono stato operato|sono stata operata|mi manca|ho subito)\\b.{0,90}\\b(?:piede|gamba|braccio|arto|cuore|schiena|ginocchio|anca|diabet|tumor|cancro|ictus|infarto|ernia|frattura|protesi|amputaz|malattia|patologia|intervento|operazione)\\b/i,
  /\\b(?:piede|gamba|braccio|arto)\\b.{0,35}\\b(?:amputat|amputazion|mancante|protesi)\\b/i,
  /\\b(?:sedia a rotelle|carrozzina|arto artificiale|protesi alla gamba|protesi al braccio)\\b/i
];
function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}
function hasHealthDisclosure(value) {
  const text=normalize(value);
  if (!text) return false;
  if (PHRASES.some(pattern => pattern.test(String(value || "")))) return true;
  return TERMS.some(term => {
    const normalized=normalize(term);
    return normalized.length >= 5 ? text.includes(normalized) : false;
  });
}
module.exports={hasHealthDisclosure};
