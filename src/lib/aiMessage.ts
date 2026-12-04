export function isValidAiMessage(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length >= 10 &&
    value.length <= 280 &&
    !/[<>]|https?:\/\//i.test(value) &&
    ![...value].some((character) => character.charCodeAt(0) < 32)
  );
}
