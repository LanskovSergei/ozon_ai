import type { MasterInfo } from "../shared/messages";
import { CONTENT_ROLES, ROLES, roleOf, type Role } from "../shared/roles";
import { visualSize } from "./frameTools";

function nodeHasImage(node: SceneNode): boolean {
  if ("fills" in node && Array.isArray(node.fills)) {
    return node.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false);
  }
  return false;
}

export function isMasterNode(node: SceneNode): node is FrameNode | ComponentNode | InstanceNode {
  return node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE";
}

export function findSlots(root: SceneNode): Map<Role, SceneNode> {
  const found = new Map<Role, SceneNode>();
  const sized = root as SceneNode & { width?: number; height?: number };
  const frame = typeof sized.width === "number" && typeof sized.height === "number"
    ? { w: sized.width, h: sized.height }
    : null;
  const visit = (node: SceneNode, depth: number) => {
    if (node.removed) return;
    if (node !== root) {
      const role = roleOf(
        node.name,
        { x: node.x, y: node.y, w: node.width, h: node.height },
        frame,
        node.type,
        nodeHasImage(node),
      );
      if (role && !found.has(role)) found.set(role, node);
    }
    if (depth >= 4 || !("children" in node)) return;
    for (const child of node.children) {
      if (!child.removed) visit(child, depth + 1);
    }
  };
  visit(root, 0);
  return found;
}

export function slotMode(slots: Map<Role, SceneNode>): "slots" | "scale" {
  const marked = CONTENT_ROLES.filter((role) => slots.has(role)).length;
  return marked >= 1 ? "slots" : "scale";
}

export function describeSelection(): MasterInfo[] {
  const page = figma.currentPage.name;
  return figma.currentPage.selection
    .filter((node): node is FrameNode | ComponentNode | InstanceNode => !node.removed && isMasterNode(node))
    .map((node) => describeMaster(node, page));
}

export function describeMaster(node: FrameNode | ComponentNode | InstanceNode, page?: string): MasterInfo {
  const slots = findSlots(node);
  const seen = visualSize(node);
  return {
    id: node.id,
    name: node.name,
    width: Math.round(seen.width > 0 ? seen.width : node.width),
    height: Math.round(seen.height > 0 ? seen.height : node.height),
    mode: slotMode(slots),
    page,
    slots: ROLES.map((role) => ({
      role,
      found: slots.has(role),
      layerName: slots.get(role)?.name,
    })),
  };
}
