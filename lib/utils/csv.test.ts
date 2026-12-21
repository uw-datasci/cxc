import { describe, expect, it } from "vitest";

import { toCsv } from "./csv";

const BOM = "\uFEFF";

describe("toCsv", () => {
  it("starts with a BOM and ends every row with CRLF", () => {
    expect(
      toCsv([
        ["a", "b"],
        ["c", "d"],
      ])
    ).toBe(`${BOM}a,b\r\nc,d\r\n`);
  });

  it("leaves nulls empty and numbers as they are", () => {
    expect(toCsv([[null, 3.25, -1, 0]])).toBe(`${BOM},3.25,-1,0\r\n`);
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv([["Doe, Jane", 'She said "hi"', "two\nlines", "cr\rhere"]])).toBe(
      `${BOM}"Doe, Jane","She said ""hi""","two\nlines","cr\rhere"\r\n`
    );
  });

  it("keeps accents and other text untouched", () => {
    expect(toCsv([["Zoë Müller", "Université de Montréal"]])).toBe(
      `${BOM}Zoë Müller,Université de Montréal\r\n`
    );
  });

  it("stops text from running as a formula", () => {
    const cells = ["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"];
    expect(toCsv([cells])).toBe(`${BOM}'=1+1,'+1,'-1,'@SUM(A1),'\tx,"'\rx"\r\n`);
  });

  it("quotes a formula that also has a comma", () => {
    expect(toCsv([['=HYPERLINK("x","y")']])).toBe(`${BOM}"'=HYPERLINK(""x"",""y"")"\r\n`);
  });

  it("only guards the start of the text", () => {
    expect(toCsv([["a=b", "Mary-Jane"]])).toBe(`${BOM}a=b,Mary-Jane\r\n`);
  });
});
