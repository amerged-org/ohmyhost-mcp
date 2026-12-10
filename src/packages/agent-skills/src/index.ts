import { openaiSkillText } from "./openai-skill-text.mjs";
import {
  GENERATED_OPENAI_SKILL_OVERRIDES,
  GENERATED_SKILL_RESOURCES,
} from "./generated-skill-resources.js";

export const OHMYHOST_SKILL_INSTALL_SOURCE = "amerged-org/ohmyhost-docs";

export interface OhmyhostSkillResource {
  readonly skillName: string;
  readonly relativePath: string;
  readonly uri: string;
  readonly version: string;
  readonly title: string;
  readonly description: string;
  readonly mimeType: "text/markdown" | "text/plain";
  readonly text: string;
}

const resources = Object.freeze(
  GENERATED_SKILL_RESOURCES.map((resource) => Object.freeze(resource)),
) satisfies readonly OhmyhostSkillResource[];
const resourcesByUri: ReadonlyMap<string, OhmyhostSkillResource> = new Map(
  resources.map((resource) => [resource.uri, resource]),
);

const openaiOverrides: Readonly<
  Record<string, { readonly text: string; readonly description?: string }>
> = GENERATED_OPENAI_SKILL_OVERRIDES;
const openaiResources = Object.freeze(
  resources.map((resource) => {
    const override = openaiOverrides[resource.uri];
    const text = openaiSkillText(override?.text ?? resource.text);
    const description = openaiSkillText(override?.description ?? resource.description);
    return text === resource.text && description === resource.description
      ? resource
      : Object.freeze({ ...resource, text, description });
  }),
);
const openaiResourcesByUri: ReadonlyMap<string, OhmyhostSkillResource> = new Map(
  openaiResources.map((resource) => [resource.uri, resource]),
);

export function listOhmyhostSkillResources(openai = false): readonly OhmyhostSkillResource[] {
  return openai ? openaiResources : resources;
}

export function readOhmyhostSkillResource(uri: string, openai = false): OhmyhostSkillResource {
  const resource = openai ? openaiResourcesByUri.get(uri) : resourcesByUri.get(uri);
  if (!resource) throw new TypeError("Unknown ohmyhost skill resource");
  return resource;
}

export function ohmyhostSkillInstallCommand(skillName: string): string {
  if (!resources.some((resource) => resource.skillName === skillName)) {
    throw new TypeError("Unknown ohmyhost skill");
  }
  return `npx skills add ${OHMYHOST_SKILL_INSTALL_SOURCE} -s ${skillName}`;
}
