// Math typesetting breaks a line after an operator, never before one. A
// non-breaking space before each operator keeps "81 ÷ 9 = 9" from wrapping
// into "81" and "÷ 9 = 9" on a phone. Only operators with a space on both
// sides are touched, so a negative number like −3 is left alone.
export const breakAfterOperators = (text: string) => text.replace(/ ([=+−×÷<>≤≥])(?= )/g, ' $1');
