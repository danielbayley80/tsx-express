# HTMX examples

[Guide](/component/README.md) | [Using HTMX](/HTMX.md) | [FAQ](/FAQ.md) | [Demo](/demo/README.md) | [Background](/BACKGROUND.md) | [Change log](/CHANGELOG.md)

These examples use `autoHtmxPartial`, `req.htmx` and `res.htmx`. See [Using HTMX](/HTMX.md) for how to set them up.

- [Search and paging](#search-and-paging)
- [Forms](#forms)
- [Updating another part of the page](#updating-another-part-of-the-page)
- [Page titles](#page-titles)

## Search and paging

This is in the [demo project](/demo/README.md) at `/search`. The page has a form, a count and a list of results.

```tsx
export default function SearchPage({ locals, ...data }: SearchData & Partial<IViewProps>) {
      return (
            <section hx-history="false">
                  <h2>{locals?.title}</h2>
                  <form action="/search" method="get" hx-get="/search" hx-target="#results" hx-push-url="true">
                        <input type="search" name="q" aria-label="Search books" defaultValue={data.q} />
                        <button type="submit">Search</button>
                  </form>
                  <ResultCount total={data.total} />
                  <div id="results">
                        <SearchResults {...data} />
                  </div>
            </section>
      );
}

export default function ResultCount({ total, oob }: { total: number; oob?: boolean }) {
      return <p id="result-count" hx-swap-oob={oob ? "true" : undefined}>{total} results</p>;
}

export default function SearchResults({ q, page, lastPage, results }: SearchData) {
      const pageUrl = (n: number) => `/search?q=${encodeURIComponent(q)}&page=${n}`;
      return (
            <>
                  <ul>
                        {results.map((book) => <li key={book.id}>{book.title}</li>)}
                  </ul>
                  {page > 1 && (
                        <a href={pageUrl(page - 1)} hx-get={pageUrl(page - 1)} hx-target="#results" hx-push-url="true">Previous</a>
                  )}
                  {page < lastPage && (
                        <a href={pageUrl(page + 1)} hx-get={pageUrl(page + 1)} hx-target="#results" hx-push-url="true">Next</a>
                  )}
            </>
      );
}
```

One route handles all of it.

```typescript
app.get('/search', (req, res) => {
      const data = findResults(String(req.query.q ?? ''), Number(req.query.page ?? 1));

      // Whole page : a direct visit, reload, boosted link or history restore.
      if (!req.htmx.isPartial) {
            res.locals.title = "Search";
            return res.renderReact(SearchPage, data);
      }

      // Initial search : updates summary and paged results.
      if (data.page === 1) {
            return res.renderReactFragments([
                  { view: SearchResults, props: data },
                  { view: ResultCount, props: { total: data.total, oob: true } },
            ]);
      }

      // Page 2+ : only the results change
      return res.renderReact(SearchResults, data);
});
```

A few things to note :

- HTMX does not tell the server which fragments it wants. The query string says what the user asked for, and the route decides what has changed
- `hx-push-url` puts the search in the address bar, so it can be bookmarked or shared
- `hx-history="false"` makes the back button request the page again. The copy HTMX saves does not include text typed into the search box, so it would come back empty
- The page number comes from the URL, so `findResults` keeps it within the pages that exist

## Forms

Give forms and links a normal `action`, `method` and `href`, then add the HTMX attributes. They will still work if JavaScript is off or HTMX has not loaded.

```tsx
export default function ContactForm({ email, error }: { email?: string; error?: string }) {
      return (
            <form action="/contact" method="post" hx-post="/contact" hx-swap="outerHTML">
                  <label htmlFor="email">Email</label>
                  <input id="email" name="email" defaultValue={email} />
                  {error && <p role="alert">{error}</p>}
                  <button type="submit">Send</button>
            </form>
      );
}
```

The same route handles both. When the form is invalid, a normal post gets the form in a full page and HTMX gets only the form.

```typescript
app.use(express.urlencoded({ extended: false }));

app.get('/contact', showView(ContactForm));

app.post('/contact', (req, res) => {
      const email = String(req.body.email ?? '');
      if (!email.includes('@')) {
            return res.status(422).renderReact(ContactForm, { email, error: 'Enter an email address' });
      }

      if (req.htmx.isPartial) return res.renderReact(ContactThanks);
      res.redirect(303, '/contact/thanks');
});
```

HTMX ignores a 422 unless you configure it, see [errors](/HTMX.md#errors). Reading the form body is left to Express.

## Updating another part of the page

There are two ways of doing this.

If the route already has the data, return it as another fragment, as in the [search example](#search-and-paging).

If the other part of the page can look after itself, trigger an event and let it reload. The route then does not need to know what is listening.

```typescript
app.post('/cart', (req, res) => {
      addToCart(req.body.id);
      res.htmx.trigger('cart-changed');
      res.renderReact(AddedMessage);
});
```

```tsx
<div hx-get="/cart/summary" hx-trigger="cart-changed from:body">
      <CartSummary />
</div>
```

This makes a second request, where a fragment does not.

## Page titles

A partial does not include your layout, so the title in the browser stays the same. If it needs to change, include a `<title>` in the partial. HTMX uses it for the page title and removes it from the content.

```tsx
<>
      <title>{`Results for ${q}`}</title>
      <SearchResults {...data} />
</>
```

Use a single string as shown, as React warns about a `<title>` with several children.

Boosted links return the full page, so the title is updated for you.
