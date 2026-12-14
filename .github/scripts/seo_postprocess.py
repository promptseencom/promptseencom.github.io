import json, re, html as html_lib, sys, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit, unquote

BASE = "https://promptseencom.github.io/"
HOST = "promptseencom.github.io"
SM_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
XHTML_NS = "http://www.w3.org/1999/xhtml"
RELEVANT_SCHEMA = {"WebSite","WebPage","CollectionPage","AboutPage","Article","BlogPosting","FAQPage","BreadcrumbList","ItemList"}
RESOURCE_RELS = {"stylesheet","icon","apple-touch-icon","manifest","preload"}

def get_attr(tag, key):
    m = re.search(r'(?<![\w:-])' + re.escape(key) + r'\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))', tag, re.I)
    return html_lib.unescape(next((x for x in m.groups() if x is not None), "")) if m else ""

def set_attr(tag, key, value):
    pat = re.compile(r'(?<![\w:-])' + re.escape(key) + r'\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)', re.I)
    replacement = key + '="' + html_lib.escape(str(value), quote=True) + '"'
    if pat.search(tag):
        return pat.sub(replacement, tag, count=1)
    return tag[:-1].rstrip() + " " + replacement + ">"

def insert_head(source, markup):
    return re.sub(r'</head\s*>', lambda m: markup + "\n" + m.group(0), source, count=1, flags=re.I)

def set_meta(source, key, value, selector="name"):
    found = False
    def repl(m):
        nonlocal found
        tag = m.group(0)
        if get_attr(tag, selector).lower() != key.lower():
            return tag
        if found:
            return ""
        found = True
        return set_attr(tag, "content", value)
    source = re.sub(r'<meta\b[^>]*>', repl, source, flags=re.I)
    if not found:
        source = insert_head(source, '<meta ' + selector + '="' + html_lib.escape(key, quote=True) + '" content="' + html_lib.escape(str(value), quote=True) + '"/>')
    return source

def set_link(source, rel, href, match_attr=None, match_value=None, add=True):
    found = False
    def repl(m):
        nonlocal found
        tag = m.group(0)
        rels = get_attr(tag, "rel").lower().split()
        if rel.lower() not in rels:
            return tag
        if match_attr and get_attr(tag, match_attr).lower() != str(match_value).lower():
            return tag
        if found:
            return ""
        found = True
        return set_attr(tag, "href", href)
    source = re.sub(r'<link\b[^>]*>', repl, source, flags=re.I)
    if not found and add:
        extra = ""
        if match_attr:
            extra = " " + match_attr + '="' + html_lib.escape(str(match_value), quote=True) + '"'
        source = insert_head(source, '<link rel="' + rel + '"' + extra + ' href="' + html_lib.escape(str(href), quote=True) + '"/>')
    return source

def set_hreflang(source, lang, href):
    return set_link(source, "alternate", href, "hreflang", lang, True)

def plain_text(fragment):
    fragment = re.sub(r'<(script|style)\b[^>]*>[\s\S]*?</\1\s*>', " ", fragment or "", flags=re.I)
    fragment = re.sub(r'<[^>]+>', " ", fragment)
    return re.sub(r'\s+', " ", html_lib.unescape(fragment)).strip()

def page_lang(rel):
    if rel.startswith("hi/"):
        return "hi-IN", "hi", "hi/", "ltr", rel[3:]
    if rel.startswith("ur/"):
        return "ur-PK", "ur", "ur/", "rtl", rel[3:]
    return "en-US", "en", "", "ltr", rel

def route_for_rel(rel):
    if rel.endswith("index.html"):
        return rel[:-10]
    return rel

def canonical_for_rel(rel):
    return BASE + route_for_rel(rel)

def rel_from_url(url):
    p = urlsplit(url)
    if p.netloc and p.netloc.lower() != HOST:
        return None
    path = unquote(p.path).lstrip("/")
    if not path:
        return "index.html"
    if path.endswith("/"):
        return path + "index.html"
    if path.endswith(".html"):
        return path
    if "." not in path.rsplit("/", 1)[-1]:
        return path + "/index.html"
    return path

def localized_url(value, canonical, prefix):
    if not value:
        return value
    absolute = urljoin(canonical, value)
    p = urlsplit(absolute)
    if p.netloc and p.netloc.lower() != HOST:
        return absolute
    path = p.path or "/"
    if path == "/hi" or path.startswith("/hi/"):
        path = path[3:] or "/"
    elif path == "/ur" or path.startswith("/ur/"):
        path = path[3:] or "/"
    if prefix:
        path = "/" + prefix + path.lstrip("/")
    if not path.startswith("/"):
        path = "/" + path
    return urlunsplit(("https", HOST, path, p.query, p.fragment))

def extract_h1(source):
    m = re.search(r'<h1\b[^>]*>([\s\S]*?)</h1\s*>', source, re.I)
    return plain_text(m.group(1)) if m else ""

def extract_title(source):
    m = re.search(r'<title\b[^>]*>([\s\S]*?)</title\s*>', source, re.I)
    return plain_text(m.group(1)) if m else ""

def extract_meta(source, key, selector="name"):
    for m in re.finditer(r'<meta\b[^>]*>', source, re.I):
        if get_attr(m.group(0), selector).lower() == key.lower():
            return get_attr(m.group(0), "content")
    return ""

def extract_faqs(source):
    out = []
    for m in re.finditer(r'<details\b[^>]*>([\s\S]*?)</details\s*>', source, re.I):
        inner = m.group(1)
        sm = re.search(r'<summary\b[^>]*>([\s\S]*?)</summary\s*>', inner, re.I)
        if not sm:
            continue
        q = plain_text(sm.group(1))
        answer_html = inner[:sm.start()] + inner[sm.end():]
        a = plain_text(answer_html)
        if q and a:
            out.append({"q": q, "a": a})
    return out

def find_breadcrumb_nav(source):
    for m in re.finditer(r'<nav\b[^>]*>[\s\S]*?</nav\s*>', source, re.I):
        opening = m.group(0).split(">", 1)[0] + ">"
        aria = get_attr(opening, "aria-label").lower()
        cls = get_attr(opening, "class").lower()
        if aria == "breadcrumb" or "breadcrumb" in cls:
            return m
    return None

def localize_breadcrumbs(source, canonical, prefix, h1):
    m = find_breadcrumb_nav(source)
    if not m:
        return source, []
    nav_html = m.group(0)
    def fix_anchor(am):
        tag = am.group(0)
        href = get_attr(tag, "href")
        if not href:
            return tag
        return set_attr(tag, "href", localized_url(href, canonical, prefix))
    nav_html = re.sub(r'<a\b[^>]*>', fix_anchor, nav_html, flags=re.I)
    crumbs = []
    for am in re.finditer(r'<a\b([^>]*)>([\s\S]*?)</a\s*>', nav_html, re.I):
        tag = "<a " + am.group(1) + ">"
        name = plain_text(am.group(2))
        href = get_attr(tag, "href")
        if name and href:
            p = urlsplit(urljoin(canonical, href))
            item_url = urlunsplit((p.scheme or "https", p.netloc or HOST, p.path, "", ""))
            if not crumbs or crumbs[-1]["item"] != item_url:
                crumbs.append({"name": name, "item": item_url})
    current = re.search(r'<(?:span|a)\b[^>]*aria-current=["\']page["\'][^>]*>([\s\S]*?)</(?:span|a)\s*>', nav_html, re.I)
    if current:
        name = plain_text(current.group(1))
        if name and (not crumbs or crumbs[-1]["item"] != canonical):
            crumbs.append({"name": name, "item": canonical})
    if h1 and (not crumbs or crumbs[-1]["item"] != canonical):
        crumbs.append({"name": h1, "item": canonical})
    source = source[:m.start()] + nav_html + source[m.end():]
    return source, crumbs

def get_schema_nodes(obj):
    if isinstance(obj, list):
        return obj
    if isinstance(obj, dict) and isinstance(obj.get("@graph"), list):
        return obj["@graph"]
    return [obj] if isinstance(obj, dict) else []

def localize_item(item, canonical, prefix):
    if isinstance(item, str):
        return localized_url(item, canonical, prefix)
    if not isinstance(item, dict):
        return item
    for key in ("url", "@id"):
        if isinstance(item.get(key), str):
            item[key] = localized_url(item[key], canonical, prefix)
    if isinstance(item.get("item"), str):
        item["item"] = localized_url(item["item"], canonical, prefix)
    elif isinstance(item.get("item"), dict):
        item["item"] = localize_item(item["item"], canonical, prefix)
    return item

def schema_script(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"

def fix_jsonld(source, canonical, lang, prefix, title, h1, description, faqs, crumbs):
    has_faq = False
    has_breadcrumb = False
    errors = []
    def repl(m):
        nonlocal has_faq, has_breadcrumb
        opening, raw, closing = m.group(1), m.group(2), m.group(3)
        try:
            obj = json.loads(raw.strip())
        except Exception as e:
            errors.append(str(e))
            return m.group(0)
        for node in get_schema_nodes(obj):
            if not isinstance(node, dict):
                continue
            typ = node.get("@type")
            types = typ if isinstance(typ, list) else [typ]
            if any(x in RELEVANT_SCHEMA for x in types):
                node["inLanguage"] = lang
            if "WebSite" in types:
                node["url"] = BASE + prefix
                action = node.get("potentialAction")
                if isinstance(action, dict):
                    target = action.get("target")
                    if isinstance(target, dict):
                        target["urlTemplate"] = BASE + prefix + "?q={search_term_string}"
                    elif isinstance(target, str):
                        action["target"] = localized_url(target, canonical, prefix)
            if "Article" in types or "BlogPosting" in types:
                if h1:
                    node["headline"] = h1
                if description:
                    node["description"] = description
                node["url"] = canonical
                node["mainEntityOfPage"] = canonical
                author = node.get("author")
                if isinstance(author, dict) and isinstance(author.get("url"), str):
                    author["url"] = localized_url(author["url"], canonical, prefix)
            if "FAQPage" in types:
                has_faq = True
                if faqs:
                    node["mainEntity"] = [{"@type":"Question","name":f["q"],"acceptedAnswer":{"@type":"Answer","text":f["a"]}} for f in faqs]
            if "BreadcrumbList" in types:
                has_breadcrumb = True
                if crumbs:
                    node["itemListElement"] = [{"@type":"ListItem","position":i+1,"name":c["name"],"item":c["item"]} for i,c in enumerate(crumbs)]
            if any(x in types for x in ("WebPage","CollectionPage","AboutPage")):
                node["name"] = h1 or title or node.get("name")
                if description:
                    node["description"] = description
                node["url"] = canonical
            if "ItemList" in types:
                items = node.get("itemListElement")
                if isinstance(items, list):
                    node["itemListElement"] = [localize_item(x, canonical, prefix) for x in items]
        return opening + json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + closing
    source = re.sub(r'(<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>)([\s\S]*?)(</script\s*>)', repl, source, flags=re.I)
    if faqs and not has_faq:
        source = insert_head(source, schema_script({"@context":"https://schema.org","@type":"FAQPage","inLanguage":lang,"mainEntity":[{"@type":"Question","name":f["q"],"acceptedAnswer":{"@type":"Answer","text":f["a"]}} for f in faqs]}))
    if crumbs and not has_breadcrumb:
        source = insert_head(source, schema_script({"@context":"https://schema.org","@type":"BreadcrumbList","inLanguage":lang,"itemListElement":[{"@type":"ListItem","position":i+1,"name":c["name"],"item":c["item"]} for i,c in enumerate(crumbs)]}))
    return source, errors

def asset_path(value, canonical):
    if not value or value.startswith(("data:","blob:","javascript:")):
        return None
    absolute = urljoin(canonical, value)
    p = urlsplit(absolute)
    if p.netloc and p.netloc.lower() != HOST:
        return None
    path = unquote(p.path).lstrip("/")
    if not path:
        path = "index.html"
    elif path.endswith("/"):
        path += "index.html"
    elif "." not in path.rsplit("/",1)[-1]:
        path += "/index.html"
    return path

def resource_refs(source):
    for m in re.finditer(r'<(img|script|source|video|audio|link)\b[^>]*>', source, re.I):
        tag = m.group(0)
        name = m.group(1).lower()
        if name == "link":
            rels = get_attr(tag,"rel").lower().split()
            if not (set(rels) & RESOURCE_RELS):
                continue
            value = get_attr(tag,"href")
        else:
            value = get_attr(tag,"src")
            if name == "video" and not value:
                value = get_attr(tag,"poster")
        if value:
            yield name, value

def fix_page(path, root, page_paths, file_paths):
    rel = path.relative_to(root).as_posix()
    lang, short, prefix, direction, base_rel = page_lang(rel)
    canonical = canonical_for_rel(rel)
    source = path.read_text(encoding="utf-8")
    original = source
    source = re.sub(r'<html\b[^>]*>', lambda m: set_attr(set_attr(m.group(0),"lang",lang),"dir",direction), source, count=1, flags=re.I)
    h1 = extract_h1(source)
    title = extract_title(source)
    description = extract_meta(source,"description")
    if not description:
        raise ValueError(rel + ": missing meta description")
    source = set_link(source,"canonical",canonical)
    source = set_meta(source,"robots","index,follow,max-image-preview:large")
    source = set_meta(source,"og:title",title,"property")
    source = set_meta(source,"og:description",description,"property")
    source = set_meta(source,"og:url",canonical,"property")
    source = set_meta(source,"og:locale",lang.replace("-","_"),"property")
    source = set_meta(source,"twitter:title",title)
    source = set_meta(source,"twitter:description",description)
    source = set_meta(source,"twitter:card","summary_large_image")
    source = set_link(source,"manifest","/site.webmanifest")
    variants = {"en":base_rel, "hi":"hi/"+base_rel, "ur":"ur/"+base_rel}
    for code, variant in variants.items():
        if variant in page_paths:
            source = set_hreflang(source,code,canonical_for_rel(variant))
    if base_rel in page_paths:
        source = set_hreflang(source,"x-default",canonical_for_rel(base_rel))
    source, crumbs = localize_breadcrumbs(source,canonical,prefix,h1)
    imgs = [m.group(0) for m in re.finditer(r'<img\b[^>]*>',source,re.I)]
    hero = ""
    for tag in imgs:
        if get_attr(tag,"fetchpriority").lower() == "high" and get_attr(tag,"src"):
            hero = get_attr(tag,"src")
            break
    if not hero:
        for tag in imgs:
            alt = get_attr(tag,"alt").lower()
            src = get_attr(tag,"src")
            if src and "logo" not in alt and "icon" not in alt:
                hero = src
                break
    hero_path = asset_path(hero,canonical) if hero else None
    if hero_path and hero_path not in file_paths:
        hero_path = None
    hero_url = "/" + hero_path if hero_path else ""
    tags = list(re.finditer(r'<link\b[^>]*>',source,re.I))
    has_image_preload = any("preload" in get_attr(m.group(0),"rel").lower().split() and get_attr(m.group(0),"as").lower()=="image" for m in tags)
    if has_image_preload:
        source = set_link(source,"preload",hero_url,"as","image",add=bool(hero_url)) if hero_url else re.sub(r'<link\b(?=[^>]*\brel=["\'][^"\']*preload[^"\']*["\'])(?=[^>]*\bas=["\']image["\'])[^>]*>\s*',"",source,flags=re.I)
    source, schema_errors = fix_jsonld(source,canonical,lang,prefix,title,h1,description,extract_faqs(source),crumbs)
    if schema_errors:
        raise ValueError(rel + ": invalid JSON-LD: " + "; ".join(schema_errors[:2]))
    if source != original:
        path.write_text(source,encoding="utf-8")
    return source != original

def fix_sitemap(root, page_paths):
    path = root / "sitemap.xml"
    if not path.exists():
        raise ValueError("sitemap.xml is missing")
    ET.register_namespace("",SM_NS)
    ET.register_namespace("xhtml",XHTML_NS)
    tree = ET.parse(path)
    sitemap = tree.getroot()
    locs = []
    for url_el in sitemap.findall("{%s}url" % SM_NS):
        loc_el = url_el.find("{%s}loc" % SM_NS)
        if loc_el is None or not loc_el.text:
            continue
        loc = loc_el.text.strip()
        rel = rel_from_url(loc)
        if rel not in page_paths:
            continue
        lang, short, prefix, direction, base_rel = page_lang(rel)
        for old in list(url_el.findall("{%s}link" % XHTML_NS)):
            url_el.remove(old)
        for code, variant in (("en",base_rel),("hi","hi/"+base_rel),("ur","ur/"+base_rel),("x-default",base_rel)):
            if variant in page_paths:
                ET.SubElement(url_el,"{%s}link" % XHTML_NS,{"rel":"alternate","hreflang":code,"href":canonical_for_rel(variant)})
        locs.append(loc)
    tree.write(path,encoding="utf-8",xml_declaration=True)
    return len(locs)

def fix_search_index(root):
    path = root / "search-index.json"
    if not path.exists():
        raise ValueError("search-index.json is missing")
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data,list):
        raise ValueError("search-index.json must be an array")
    for item in data:
        if not isinstance(item,dict):
            continue
        u = str(item.get("u",""))
        if u.startswith("/hi/") or u == "/hi":
            item["l"] = "hi"
        elif u.startswith("/ur/") or u == "/ur":
            item["l"] = "ur"
        else:
            item["l"] = "en"
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    return data

def fix_robots(root):
    path = root / "robots.txt"
    current = path.read_text(encoding="utf-8") if path.exists() else "User-agent: *\nAllow: /\n"
    lines = [x for x in current.splitlines() if not x.strip().lower().startswith("sitemap:")]
    lines += ["", "Sitemap: " + BASE + "sitemap.xml"]
    path.write_text("\n".join(lines).strip() + "\n",encoding="utf-8")

def validate_site(root, page_paths, search_data):
    file_paths = {p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()}
    issues = []
    pages = sorted(page_paths)
    langs = {"en":0,"hi":0,"ur":0}
    expected_canonicals = set()
    for rel in pages:
        path = root / rel
        source = path.read_text(encoding="utf-8")
        lang, short, prefix, direction, base_rel = page_lang(rel)
        langs[short] += 1
        canonical = canonical_for_rel(rel)
        expected_canonicals.add(canonical)
        html_tag = re.search(r'<html\b[^>]*>',source,re.I)
        if not html_tag or get_attr(html_tag.group(0),"lang") != lang or get_attr(html_tag.group(0),"dir") != direction:
            issues.append(rel + ": html lang/dir")
        canonical_tags = [m.group(0) for m in re.finditer(r'<link\b[^>]*>',source,re.I) if "canonical" in get_attr(m.group(0),"rel").lower().split()]
        if len(canonical_tags)!=1 or get_attr(canonical_tags[0],"href") != canonical:
            issues.append(rel + ": canonical")
        desc = extract_meta(source,"description")
        title = extract_title(source)
        if not title or not desc or not extract_h1(source):
            issues.append(rel + ": title/description/H1")
        robots = extract_meta(source,"robots").lower()
        if "index" not in robots or "follow" not in robots or "noindex" in robots:
            issues.append(rel + ": robots")
        if extract_meta(source,"og:url","property") != canonical or extract_meta(source,"og:locale","property") != lang.replace("-","_"):
            issues.append(rel + ": Open Graph URL/locale")
        if extract_meta(source,"og:title","property") != title or extract_meta(source,"og:description","property") != desc:
            issues.append(rel + ": Open Graph title/description")
        if extract_meta(source,"twitter:title") != title or extract_meta(source,"twitter:description") != desc:
            issues.append(rel + ": Twitter metadata")
        alt_map = {}
        for m in re.finditer(r'<link\b[^>]*>',source,re.I):
            tag=m.group(0)
            if "alternate" in get_attr(tag,"rel").lower().split() and get_attr(tag,"hreflang"):
                alt_map[get_attr(tag,"hreflang")] = get_attr(tag,"href")
        for code,variant in (("en",base_rel),("hi","hi/"+base_rel),("ur","ur/"+base_rel),("x-default",base_rel)):
            if variant in page_paths and alt_map.get(code) != canonical_for_rel(variant):
                issues.append(rel + ": hreflang " + code)
        faqs = extract_faqs(source)
        nav_match = find_breadcrumb_nav(source)
        schema_nodes = []
        for m in re.finditer(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script\s*>',source,re.I):
            try:
                schema_nodes.extend(get_schema_nodes(json.loads(m.group(1).strip())))
            except Exception:
                issues.append(rel + ": invalid JSON-LD")
        faq_node = next((n for n in schema_nodes if isinstance(n,dict) and n.get("@type")=="FAQPage"),None)
        breadcrumb_node = next((n for n in schema_nodes if isinstance(n,dict) and n.get("@type")=="BreadcrumbList"),None)
        for node in schema_nodes:
            if not isinstance(node,dict):
                continue
            typ=node.get("@type")
            types=typ if isinstance(typ,list) else [typ]
            if any(x in RELEVANT_SCHEMA for x in types) and node.get("inLanguage") != lang:
                issues.append(rel + ": schema language " + str(typ))
            if "Article" in types or "BlogPosting" in types:
                main=node.get("mainEntityOfPage")
                if isinstance(main,dict):
                    main=main.get("@id") or main.get("url")
                if node.get("headline") != extract_h1(source) or node.get("description") != desc or node.get("url") != canonical or main != canonical:
                    issues.append(rel + ": Article fields")
            if "BreadcrumbList" in types and nav_match:
                for item in node.get("itemListElement",[]):
                    target=item.get("item") if isinstance(item,dict) else None
                    if isinstance(target,dict):
                        target=target.get("@id") or target.get("url")
                    if isinstance(target,str):
                        p=urlsplit(target).path
                        if prefix and not p.startswith("/"+prefix):
                            issues.append(rel + ": breadcrumb locale URL")
                        if not prefix and (p.startswith("/hi/") or p.startswith("/ur/")):
                            issues.append(rel + ": English breadcrumb URL")
        if faqs and (not faq_node or len(faq_node.get("mainEntity",[])) != len(faqs)):
            issues.append(rel + ": FAQ schema count")
        if nav_match and not breadcrumb_node:
            issues.append(rel + ": missing BreadcrumbList")
        manifest = [m.group(0) for m in re.finditer(r'<link\b[^>]*>',source,re.I) if "manifest" in get_attr(m.group(0),"rel").lower().split()]
        if len(manifest)!=1 or get_attr(manifest[0],"href")!="/site.webmanifest":
            issues.append(rel + ": manifest href")
        for name,value in resource_refs(source):
            asset=asset_path(value,canonical)
            if asset and asset not in file_paths:
                issues.append(rel + ": missing " + name + " " + value)
    if not (root/"site.webmanifest").exists():
        issues.append("site.webmanifest missing")
    sitemap = ET.parse(root/"sitemap.xml").getroot()
    locs=set()
    for url_el in sitemap.findall("{%s}url" % SM_NS):
        loc_el=url_el.find("{%s}loc" % SM_NS)
        if loc_el is not None and loc_el.text:
            locs.add(loc_el.text.strip())
    if locs != expected_canonicals:
        issues.append("sitemap URLs do not match HTML pages")
    if len(search_data) != len(pages):
        issues.append("search index count does not match HTML pages")
    if not any(line.strip().lower()=="sitemap: "+BASE+"sitemap.xml" for line in (root/"robots.txt").read_text(encoding="utf-8").splitlines()):
        issues.append("robots.txt sitemap directive")
    css = root/"style.css"
    if not css.exists() or not re.search(r'@media',css.read_text(encoding="utf-8",errors="ignore"),re.I):
        issues.append("responsive CSS media queries missing")
    if issues:
        raise ValueError("SEO validation failed (%d issues):\n- %s" % (len(issues), "\n- ".join(issues[:80])))
    return {"pages":len(pages),"languages":langs,"sitemap_urls":len(locs),"search_entries":len(search_data),"assets_checked":"all local image/script/style/manifest/preload references"}

def run(root):
    root=Path(root).resolve()
    if not root.is_dir():
        raise ValueError("site directory not found: "+str(root))
    page_paths={p.relative_to(root).as_posix() for p in root.rglob("*.html") if p.name!="404.html"}
    if not page_paths:
        raise ValueError("no indexable HTML pages found")
    file_paths={p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()}
    changed=0
    for rel in sorted(page_paths):
        changed += int(fix_page(root/rel,root,page_paths,file_paths))
    sitemap_count=fix_sitemap(root,page_paths)
    search_data=fix_search_index(root)
    fix_robots(root)
    result=validate_site(root,page_paths,search_data)
    result["changed_html_pages"]=changed
    result["sitemap_urls_processed"]=sitemap_count
    print("SEO_POSTPROCESS_OK "+json.dumps(result,ensure_ascii=False,sort_keys=True))

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python3 .github/scripts/seo_postprocess.py /path/to/site")
    run(sys.argv[1])
