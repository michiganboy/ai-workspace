# Discover and author skills

For Salesforce work, look up relevant skills in the [official Salesforce Skills Library](https://github.com/forcedotcom/sf-skills). Read the selected skill's instructions and required references even when the skill is not installed locally. Check its prerequisites before using commands or scripts. Consult official Salesforce docs for gaps. Upstream examples must fit Carly's approved plan and verified sandbox.

Check `skills/*/SKILL.md` for a matching workspace skill. Read the file directly in Copilot when using a skill from this folder. To enable native discovery in another compatible repo, copy the entire skill directory to a supported location such as `.github/skills/`. See [VS Code Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills).

When a workflow proves repeatable, capture its trigger, inputs, steps, and verification in the active project's progress notes. If Carly approves creating the skill:

1. Create `skills/<slug>/SKILL.md` with YAML frontmatter containing `name` (matching the folder) and `description` (what the skill does and when to use it).
2. Include prerequisites, input placeholders, steps, verification, and common recovery steps. Keep scripts, examples, and references in the skill folder and link to them with relative paths. Document external tools and credentials as prerequisites.
3. Replace project-specific filenames, org identifiers, and private data with explicit inputs or synthetic examples. Review the folder as if it had been copied into a clean repo and verify it can run from its documented inputs.
