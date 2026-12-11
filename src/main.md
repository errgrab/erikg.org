---
layout: base.html
title: Main
permalink: /main/
eyebrow: SYSTEM // INDEX
---

<!-- TODO: make a good front-page
<nav aria-label="Primary sections">
  <ul>
    <li><a href="/site/" class="self">~/index</a></li>
    <li><a href="/notes/">/notes</a></li>
    <li><a href="/lab/">/lab</a></li>
    <li><a href="/me/">/me</a></li>
  </ul>
</nav>

<div class="grid">
  <div class="box">
    <p class="eyebrow"># ARCHIVE SIZE</p>
    <p><strong>{{ collections.posts.size }}</strong> published logs</p>
    <p><small>Compiled: {{ "now" | date: "%Y-%m-%d" }}</small></p>
  </div>

  <div class="box">
    <p class="eyebrow">CURRENT STATUS</p>
    <p>Go slow and fix things.</p>
    <p><small>Loc: Sorocaba, BR &bull; <kbd>ONLINE</kbd></small></p>
  </div>

  <div class="box">
    <p class="eyebrow">RANDOM ACCESS</p>
    <p>Don't know where to start?</p>
    <p><a href="#random" id="random-link">[jump to random entry &rarr;]</a></p>
  </div>
</div>

<hr />

<h2>Pinned Artifacts</h2>
<div class="cols">
  {% assign featured = collections.featured | reverse %}
  {% for item in featured %}
  <article>
    <p class="eyebrow">{{ item.date | date: "%Y-%m-%d" }}</p>
    <h3><a href="{{ item.url }}">{{ item.data.title }}</a></h3>
    {% if item.data.description %}
      <p>{{ item.data.description }}</p>
    {% endif %}
  </article>
  {% endfor %}
</div>

<hr />

<h2>Writing &amp; Logs</h2>
<p class="narrow-text">
  Press <kbd>/</kbd> to filter titles, or browse the full log below.
</p>

<table style="width: 100%;" id="log-table">
  <thead>
    <tr>
      <th>Date</th>
      <th>Title</th>
      <th>Tag</th>
      <th>Words</th>
    </tr>
  </thead>
  <tbody>
    {% assign posts = collections.posts | reverse %}
    {% for post in posts %}
    <tr>
      <td style="white-space: nowrap;"><code>{{ post.date | date: "%Y-%m-%d" }}</code></td>
      <td>
        <a href="{{ post.url }}">{{ post.data.title }}</a>
        {% if post.data.draft %}<a class="broken" title="Work in progress">[wip]</a>{% endif %}
      </td>
      <td>{{ post.data.eyebrow | default: "NOTE" }}</td>
      <td>{{ post.templateContent | strip_html | number_of_words }}w</td>
    </tr>
    {% endfor %}
  </tbody>
</table>
-->

<nav>

{% for note in collections.notes %}
- [{{ note.data.title }}](/{{ note.fileSlug }})
{% endfor %}

</nav>
