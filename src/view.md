---
layout: base.html
pagination:
  data: collections.notes
  size: 1
  alias: entry
permalink: /{{ entry.fileSlug }}/
eleventyComputed:
  title: "{{ entry.data.title }}"
  eyebrow: "{{ entry.data.eyebrow }}"
---

{{ entry.templateContent }}
