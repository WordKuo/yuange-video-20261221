# 财富认知局视频生产规则

在这个目录制作或调整视频前，必须先阅读 [STORY.md](STORY.md)（含第10节新版流程）以及 [story.custom.example.json](story.custom.example.json)。封面按 [COVER.md](COVER.md)。
新视频使用 version 2、真实最终旁白及两份独立时间证据；不得以比例均分时间、伪造 forced/TTS、重复混音、降级 v1、移除 quality 或跳过 check 来让渲染成功。
现有旧视频保持原始样式与 JSON，未要求修改时不要重新渲染或覆盖已发布内容。
每个 Agent 只负责分工内产物，需明确版本、文件路径和未通过项目。按真实语音断句，完整语义高亮；音效先标意图，使用合法素材并回填 src。渲染前运行 npm run story -- check ...，失败回退修复；预览及成片也应检查真实画面和听感。未听审或实际未出片不得称已验收。
新增任何 JSON 字段必须同步 TypeScript、验证器、渲染器、例子和 Markdown；默认值保持现有模板。
