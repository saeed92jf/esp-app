import fs from "node:fs";
import path from "node:path";
import {
  ESP_BANK_FLAT_NODES,
  ESP_BANK_NODE_BY_ID,
  getEspBankBreadcrumbs,
} from "../../src/config/esp-bank-navigation";

const rootDir = path.resolve(__dirname, "../..");
const enMessages = JSON.parse(
  fs.readFileSync(path.join(rootDir, "messages/en.json"), "utf8")
) as { EspBank?: { nodes?: Record<string, string> } };
const faMessages = JSON.parse(
  fs.readFileSync(path.join(rootDir, "messages/fa.json"), "utf8")
) as { EspBank?: { nodes?: Record<string, string> } };

const seenIds = new Set<string>();
const seenRoutes = new Set<string>();
const errors: string[] = [];

for (const node of ESP_BANK_FLAT_NODES) {
  if (seenIds.has(node.id)) {
    errors.push(`Duplicate node id: ${node.id}`);
  }
  seenIds.add(node.id);

  if (node.parentId !== null && !ESP_BANK_NODE_BY_ID[node.parentId]) {
    errors.push(`Invalid parentId "${node.parentId}" on node "${node.id}"`);
  }

  if (!enMessages.EspBank?.nodes?.[node.titleKey]) {
    errors.push(`Missing en.json EspBank.nodes.${node.titleKey}`);
  }
  if (!faMessages.EspBank?.nodes?.[node.titleKey]) {
    errors.push(`Missing fa.json EspBank.nodes.${node.titleKey}`);
  }

  if (node.route) {
    if (seenRoutes.has(node.route)) {
      errors.push(`Duplicate route: ${node.route}`);
    }
    seenRoutes.add(node.route);

    const pagePath = path.join(
      rootDir,
      "src/app/[locale]",
      node.route.replace(/^\//, ""),
      "page.tsx"
    );
    if (!fs.existsSync(pagePath)) {
      errors.push(`Missing page.tsx for route ${node.route} at ${pagePath}`);
    }

    const breadcrumbs = getEspBankBreadcrumbs(node.route);
    if (breadcrumbs.length === 0 || breadcrumbs[breadcrumbs.length - 1]?.id !== node.id) {
      errors.push(`Invalid breadcrumbs for route ${node.route}`);
    }
  }
}

if (errors.length > 0) {
  console.error("ESP BANK route validation FAILED:\n" + errors.join("\n"));
  process.exit(1);
}

console.log(
  `ESP BANK route validation PASSED: ${ESP_BANK_FLAT_NODES.length} nodes, ${seenRoutes.size} routes, 0 errors.`
);
