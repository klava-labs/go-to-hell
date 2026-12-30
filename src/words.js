// One entry per language. Add yours: `swear` is what gets you into the fifth circle,
// `doubt` (not believing the agent) the sixth, `polite` next to a swear word the eighth.
const L = "(?<![\\p{L}\\p{N}_])", R = "(?![\\p{L}\\p{N}_])";
export const languages = {
  english: {
    swear: `${L}(?:(?:mother)?f+u+c+k\\p{L}*|fck\\p{L}*|(?:bull|horse|dog)?shit(?!ake)\\p{L}*|wtf|ffs|gtfo|(?:dumb|jack)?ass(?:hole\\p{L}*)?${R}|god ?damn\\p{L}*|damn(?:ed|it)?${R}|bitch\\p{L}*|bastards?${R}|crap(?:py)?${R}|cunts?${R}|dickheads?${R}|bollocks|piss(?:ed)? off)`,
    doubt: `${L}(?:are you sure|did you (?:really|actually)|you(?:'re| are) lying|you lied|is (?:that|this) (?:really|actually) true|are you (?:alive|there|dead|stuck|kidding))${R}`,
    polite: `${L}(?:please|pls|plz|thanks|thank you|thx)${R}`,
  },
  russian: {
    swear: `${L}(?:(?:на|по|о|а|до|ни|за|не|от)?ху(?:й|е|ё|я|и(?!т)|ю)\\p{L}*|[а-яё]{0,6}пизд\\p{L}*|(?:за|на|у|вы|отъ|про|разъ|до|подъ|съ|по|въ|пере|объ|недо|взъ|при)?[её]б(?:а|у|ё|и(?!тд)|л|н|ы|е|ш|ц|т)\\p{L}*|долбо[её]б\\p{L}*|(?:за)?бля(?:ть|дь|ди|дск\\p{L}*)?${R}|сук(?:а|и|у|ой)${R}|сучар\\p{L}*|муд(?:ак|ач|ил)\\p{L}*|г[оа]вн\\p{L}*|[гк]андон\\p{L}*|залуп\\p{L}*)`,
    doubt: `${L}(?:ты уверен\\p{L}*|точно(?=\\s*\\?)|вр[её]шь|ты (?:жива?|тут|там|умер\\p{L}*|завис\\p{L}*)(?=[\\s?!.,]|$))`,
    polite: `${L}(?:пожалуйста|плиз|спасибо)${R}`,
  },
};
const any = (k) => { const re = new RegExp(Object.values(languages).map((l) => l[k]).join("|"), "iu"); return (t) => re.test(t); };
export const swears = any("swear"), doubts = any("doubt"), polite = any("polite");
