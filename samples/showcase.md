---
title: MarkFlow Showcase
author: Iyad Sultan
date: 2026-06-21
---

# MarkFlow Showcase

This document exercises the new rendering features. The YAML frontmatter above is
stripped from this preview.

## Math with KaTeX

Inline math like $E = mc^2$ renders inside paragraphs. Display math too:

$$
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

A summation: $\sum_{i=1}^{n} i = \frac{n(n+1)}{2}$

## Diagrams with Mermaid

```mermaid
flowchart LR
  A[Open .md] --> B{Editor mode?}
  B -->|Raw| C[CodeMirror]
  B -->|Rich| D[TipTap]
  C --> E[Preview]
  D --> E[Preview]
```

## Code highlighting

```python
def fib(n: int) -> int:
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

## A table

| Feature  | Status |
| -------- | ------ |
| Mermaid  | ✅     |
| KaTeX    | ✅     |
| TOC      | ✅     |

### Subsection for the TOC

Some text under a third-level heading so the table of contents has depth.
