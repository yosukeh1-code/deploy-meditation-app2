---
name: light-novel-creator
description: Create long-form light-novel style fiction with worldbuilding and character design, and write the outputs as Markdown files in an outputs/novel-name directory. Use when a user asks to draft or plan a light novel, build its setting/characters, or produce a multi-chapter novel with structured file output.
---

# Light Novel Creator

## Overview
Create a long-form light novel (ライトノベル風) including worldbuilding, character sheets, and the novel body. Always output Markdown files and place them in outputs/novel-name with the required three documents.

## Workflow (use in order)

### 1. Intake and missing info
- Ask for missing details before writing.
- Use the intake checklist: references/intake.md
- Ask 3-6 questions at a time to avoid overload.
- Confirm output language and file naming preference (Japanese or English filenames).

### 2. Confirm scope and deliverable plan
- For long works, propose an installment plan: full outline first, then chapters in batches.
- Confirm target length (volumes/arcs/chapters) and desired ending.
- Summarize the agreed plan back to the user before generating files.

### 3. Create output scaffold
- Ensure output directory: outputs/<novel-slug>.
- Use scripts/create_novel_scaffold.py to create the three required files.
- Prefer Japanese filenames when the user expects Japanese outputs.

Example:
```bash
scripts/create_novel_scaffold.py --title "<title>" --outputs-dir outputs --japanese-filenames
```

### 4. Fill worldbuilding
- Open references/templates.md and follow the worldbuilding template.
- Keep it concise but specific: rules, factions, daily life, key locations.
- Write to the worldbuilding file (世界観設定 or world.md).

### 5. Fill character settings
- Use the character template from references/templates.md.
- Ensure protagonist desire, flaw, and voice are clear.
- Include 3-6 main cast members and a clear opposing force.
- Write to the character file (キャラクター設定 or characters.md).

### 6. Outline and write the novel body
- Start with an overall synopsis and chapter outline.
- Then write the first installment (e.g., first 1-3 chapters) in light-novel style.
- Maintain readable pacing, clear POV, and voice suited to ライトノベル.
- Write to the novel body file (小説本体 or novel.md).

### 7. Continue in installments
- For long works, continue chapter batches on request.
- Track what has already been written and update the outline if it changes.

### 8. Quality checks
- Ensure all outputs are Markdown.
- Ensure the three files exist under outputs/novel-name.
- Check for consistency in names, rules, and timeline.

## Style guidelines (ライトノベル風)
- Short, punchy sentences mixed with expressive internal monologue.
- Clear character voice and dialogue rhythm.
- Vivid but not overly dense descriptions.
- Occasional comedic beats or emotional highlights to keep momentum.

## Resources

### scripts/
- create_novel_scaffold.py: Create outputs/novel-name and required Markdown files.

### references/
- intake.md: Questions to gather missing info.
- templates.md: Markdown templates for worldbuilding, characters, and novel body.
