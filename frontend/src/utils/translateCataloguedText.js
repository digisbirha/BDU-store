export default function translateCataloguedText(value, dictionary) {
  if (typeof value !== 'string') return value;

  const dictionaryKeys = Object.keys(dictionary).sort((left, right) => right.length - left.length);
  const isWordCharacter = (character) => Boolean(character && /[\p{L}\p{N}]/u.test(character));
  const replacePhrase = (text, phrase, replacement) => {
    let start = 0;
    let index = text.indexOf(phrase, start);
    let result = '';

    while (index !== -1) {
      const before = text[index - 1];
      const after = text[index + phrase.length];
      result += text.slice(start, index);
      result += !isWordCharacter(before) && !isWordCharacter(after) ? replacement : phrase;
      start = index + phrase.length;
      index = text.indexOf(phrase, start);
    }

    return result + text.slice(start);
  };

  return dictionaryKeys.reduce((translated, key) => replacePhrase(translated, key, dictionary[key]), value);
}