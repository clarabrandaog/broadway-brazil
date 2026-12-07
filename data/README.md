# Broadway to Brazil: database

Anglophone musicals (Broadway, Off-Broadway, West End, Australia) and their Brazilian productions, 1962 to December 2026.

## Files

**shows.json** (146 records), one per original musical

| field | meaning |
|---|---|
| id | slug, e.g. `les-miserables` |
| title | original English title |
| origin_venue | Broadway, Off-Broadway, West End, Australia... |
| origin_city | city of the first full commercial English-language production |
| origin_year | year of that production |
| first_staged_year | earliest staging of any kind (tryouts, regional runs, non-English premieres); equals origin_year when nothing came earlier |
| broadway_year | Broadway opening year, null if it never played Broadway |
| notes | earlier non-English premieres, tryouts, other context |

**productions.json** (211 records), one per Brazilian production

| field | meaning |
|---|---|
| id | `<show_id>-<production_number>` |
| show_id | links to shows.json |
| title_pt | Brazilian title |
| production_number | 1 = first Brazilian production of that show |
| announced / opened | dates as `YYYY`, `YYYY-MM` or `YYYY-MM-DD` |
| announced_precision / opened_precision | year, month or day |
| city, theatre, producer, translator | null when unknown |
| notes | free text (returns, revivals merged into one run, caveats) |
| sources | list of `{label, url, date?}` |

## Rules

- **Announced but unreleased:** `opened` is null (23 productions). Status is derived and not stored.
- **Lag:** compute it as `opened` minus `origin_year` (or minus `broadway_year`) for production 1. It is not stored.
- **Origin:** the first full commercial English-language run. Earlier non-English premieres go in notes, e.g. Les Misérables (Paris 1980) and Rocky (Hamburg 2012).
- **What's included:** Off-Broadway titles and productions outside Rio and São Paulo. Closing dates are not tracked.

## Sources

- 1962 to 2016: the Cardoso/Barea list on A Broadway é Aqui, and Cardoso, Fernandes & Cardoso Filho, *Música Hodie*, 2016.
- 1960s Rio de Janeiro: the PEHL/UFRJ *Estrelas e Malditos* archive of theatre productions, which indexes press coverage in the Hemeroteca Digital. It added How to Succeed (1964) and The Fantasticks (1965), and corrected My Fair Lady (1962) and Hello, Dolly! (1966). The archive's Brazilian musicals are outside this database's scope.
- MCDb (Musical Cast Database, mcdb.musicalcast.com.br), a collaborative catalog of Brazilian musicals with theatres, credits and casts. Treated as the most reliable source: where it disagrees with the Cardoso list on a year, theatre or credit, MCDb wins. It supplied the premiere theatre and city for over 100 productions, added Promises, Promises (1970), Fiddler on the Roof (1971), Pippin (1974), Hair (1978), Naked Boys Singing! (2003) and Aí Vem o Dilúvio (2000), and moved Jesus Christ Superstar to March 1972 in São Paulo. Overrides live in data_mcdb.py in the build.
- 2016 to 2026: A Broadway é Aqui news and yearly agendas, and BroadwayWorld Brazil.
- Every production links to at least one source.

## To verify

- **Origin years:** checked on 6 Dec 2026 against Wikipedia's production lists, with IBDB for the 2026 Broadway transfers. Not yet confirmed: Chaplin, The Cher Show and Elvis: A Musical Revolution (no usable Wikipedia page) and Les Misérables (no list).
- **Announcements that may be stale:** Anastasia, Big Fish, Some Like It Hot, Carousel, King Kong, I Love You Because.
- **Sunset Boulevard 2019:** may not be the first Brazilian production.
- **La Cage aux Folles 2026:** the opening date is unconfirmed.
- **1962 to 2016 coverage:** the paper's totals add up to 89 Broadway/West End entries. The blog table has 94.
