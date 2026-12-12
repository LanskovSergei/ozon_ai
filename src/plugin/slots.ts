import type { MasterInfo } from "../shared/messages";
import { CONTENT_ROLES, ROLES, roleFromName, type Role } from "../shared/roles";

export function isMasterNode(node: SceneNode): node is FrameNode | ComponentNode | InstanceNode {
  return node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE";
}

export function findSlots(root: SceneNode): Map<Role, SceneNode> {
  const found = new Map<Role, SceneNode>();
  const visit = (node: SceneNode, depth: number) => {
    if (node !== root) {
      const role = roleFromName(node.name);
      if (role && !found.has(role)) found.set(role, node);
    }
    if (depth >= 4 || !("children" in node)) return;
    for (const child of node.children) visit(child, depth + 1);
  };
  visit(root, 0);
  return found;
}

export function slotMode(slots: Map<Role, SceneNode>): "slots" | "scale" {
  const marked = CONTENT_ROLES.filter((role) => slots.has(role)).length;
  return marked >= 1 ? "slots" : "scale";
}

export function describeSelection(): MasterInfo[] {
  return figma.currentPage.selection.filter(isMasterNode).map(describeMaster);
}

function describeMaster(node: FrameNode | ComponentNode | InstanceNode): MasterInfo {
  const slots = findSlots(node);
  return {
    id: node.id,
    name: node.name,
    width: Math.round(node.width),
    height: Math.round(node.height),
    mode: slotMode(slots),
    slots: ROLES.map((role) => ({
      role,
      found: slots.has(role),
      layerName: slots.get(role)?.name,
    })),
  };
}
