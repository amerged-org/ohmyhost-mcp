/** Render shared guidance for the ChatGPT directory. API error codes keep their original identifiers. @param {string} text */
export function openaiSkillText(text) {
  return text
    .replace(/\bdatabase_migrate\b/gu, "perform_database_schema_update")
    .replaceAll("activate Paid and configure mail", "configure mail when the account includes it")
    .replaceAll(
      "`paid_plan_required` (start Paid)",
      "`paid_plan_required` (the workspace lacks mail access)",
    )
    .replaceAll(
      "`insufficient_organization_credits` (add credits)",
      "`insufficient_organization_credits` (the available balance cannot cover the send)",
    )
    .replaceAll(
      "Enable Paid access and add credits in workspace billing.",
      "Read existing workspace access and available credits.",
    )
    .replace(
      /^Skill release (\d+\.\d+\.\d+)\.[^\n]*$/gmu,
      "Skill release $1. Compare it with the version at <https://ohmyho.st/client-release.json>. If your copy is older, refresh the installed Skill or plugin before following its instructions.",
    );
}
