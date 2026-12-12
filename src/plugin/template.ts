import { DISCLAIMER } from "../shared/brand";

export async function createTemplate(): Promise<void> {
  await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  await figma.loadFontAsync({ family: "Inter", style: "Medium" });
  await figma.loadFontAsync({ family: "Inter", style: "Bold" });

  const frame = figma.createFrame();
  frame.name = "Мастер — кредитная карта";
  frame.resize(1080, 1080);
  frame.clipsContent = true;
  frame.fills = [{ type: "SOLID", color: hex("#005BFF") }];

  const visual = figma.createRectangle();
  visual.name = "visual";
  visual.resize(420, 440);
  visual.x = 600;
  visual.y = 160;
  visual.cornerRadius = 40;
  visual.fills = [{ type: "SOLID", color: hex("#E7EEFF") }];
  frame.appendChild(visual);

  frame.appendChild(place(text("logo", "ozon банк", 32, "Bold"), 64, 64));
  frame.appendChild(place(text("headline", "140 дней", 112, "Bold"), 64, 200));
  const subhead = text("subhead", "Льготный период\nна покупки на Ozon", 40, "Medium");
  subhead.resize(500, subhead.height);
  frame.appendChild(place(subhead, 64, 360));

  const button = figma.createFrame();
  button.name = "cta";
  button.resize(240, 72);
  button.cornerRadius = 16;
  button.fills = [{ type: "SOLID", color: hex("#FFFFFF") }];
  const label = text("cta-label", "Оформить", 28, "Bold");
  label.fills = [{ type: "SOLID", color: hex("#005BFF") }];
  button.appendChild(label);
  label.x = 48;
  label.y = 18;
  frame.appendChild(place(button, 64, 540));

  const bar = figma.createFrame();
  bar.name = "disclaimer";
  bar.resize(1080, 210);
  bar.fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 0.45 }];
  const legal = text("disclaimer-text", DISCLAIMER, 15, "Regular");
  legal.resize(1000, legal.height);
  bar.appendChild(legal);
  legal.x = 40;
  legal.y = 16;
  frame.appendChild(place(bar, 0, 870));

  const center = figma.viewport.center;
  frame.x = Math.round(center.x - 540);
  frame.y = Math.round(center.y - 540);
  figma.currentPage.selection = [frame];
  figma.viewport.scrollAndZoomIntoView([frame]);
}

function text(name: string, value: string, size: number, style: string): TextNode {
  const node = figma.createText();
  node.name = name;
  node.fontName = { family: "Inter", style };
  node.fontSize = size;
  node.characters = value;
  node.fills = [{ type: "SOLID", color: hex("#FFFFFF") }];
  node.lineHeight = { unit: "PERCENT", value: 110 };
  node.textAutoResize = "HEIGHT";
  return node;
}

function place<T extends SceneNode>(node: T, x: number, y: number): T {
  node.x = x;
  node.y = y;
  return node;
}

function hex(value: string): RGB {
  const raw = value.replace("#", "");
  return {
    r: parseInt(raw.slice(0, 2), 16) / 255,
    g: parseInt(raw.slice(2, 4), 16) / 255,
    b: parseInt(raw.slice(4, 6), 16) / 255,
  };
}
