import { describe, expect, it } from "vitest";
import { pageCss } from "../scripts/page-css.mjs";

const page = (classes: string) => `<div class="${classes}"><svg class="size-4"></svg></div>`;

describe("the styles a page carries", () => {
  it("keeps the rules whose classes the page has, and those that name none", () => {
    const css = pageCss(".p-4{padding:1rem}.p-8{padding:2rem}body{margin:0}.card .title{font-weight:600}.size-4{width:1rem}");
    expect(css.for(page("p-4 card"))).toBe(".p-4{padding:1rem}body{margin:0}.size-4{width:1rem}");
  });

  it("reads escaped class names, and HTML's own escapes", () => {
    const css = pageCss(String.raw`.sm\:p-1\.5{padding:6px}.\[\&_svg\]\:size-4 svg{width:1rem}.\32 xl\:p-2{padding:8px}.w-1\/2{width:50%}`);
    expect(css.for(page("sm:p-1.5"))).toBe(String.raw`.sm\:p-1\.5{padding:6px}`);
    expect(css.for(page("[&amp;_svg]:size-4 2xl:p-2"))).toBe(String.raw`.\[\&_svg\]\:size-4 svg{width:1rem}.\32 xl\:p-2{padding:8px}`);
  });

  it("keeps a rule when it cannot tell: states, attributes, and what a pseudo-class holds", () => {
    const rules = ".a:hover{color:red}.a:not(.b){color:red}.a:where(.dark,.dark *){color:red}.a[data-x='.c']{color:red}[data-open]{color:red}";
    expect(pageCss(rules).for(page("a"))).toBe(rules);
  });

  it("has the dark theme's rules, which the page's script turns on before the first paint", () => {
    expect(pageCss(".dark{--ink:white}.light{--ink:black}").for(page(""))).toBe(".dark{--ink:white}");
  });

  it("looks inside layers and media queries, keeps the order of layers, and drops what is left empty", () => {
    const css = pageCss("@layer base,utilities;@layer utilities{.a{color:red}@media (width>=40rem){.b{color:red}}}@media print{.c{color:red}}");
    expect(css.for(page("a"))).toBe("@layer base,utilities;@layer utilities{.a{color:red}}");
    expect(css.for(page("b"))).toBe("@layer base,utilities;@layer utilities{@media (width>=40rem){.b{color:red}}}");
  });

  it("takes an animation or a registered property only with a rule that uses it", () => {
    const css = pageCss(".spin{animation:turn 1s}@keyframes turn{to{rotate:1turn}}@keyframes blink{to{opacity:0}}@property --x{syntax:'*';inherits:false}");
    expect(css.for(page("spin"))).toBe(".spin{animation:turn 1s}@keyframes turn{to{rotate:1turn}}");
    expect(css.for(page("other"))).toBe("");
  });
});
