+++
title = "Rust Snippet"
date = 2026-06-04
description = "Testing fenced code blocks and monospace styling."
[taxonomies]
tags = ["rust", "code"]
categories = ["engineering"]
[extra]
author = "Test Author"
reading_time = "3 min"
+++

# Rust Snippet

You said you may eventually build your own static generator in Rust, so this post includes a small code sample.

```rust
#[derive(Debug)]
struct PostMeta {
    title: String,
    slug: String,
}

fn render(meta: &PostMeta) -> String {
    format!("<h1>{}</h1>", meta.title)
}
```

## Why this is useful

Code blocks usually reveal spacing issues very quickly, especially if your theme uses custom fonts or a narrow content column.
