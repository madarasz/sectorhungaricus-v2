---
title: Válassz Kill Teamet
hide-title: false
slug: choose-a-team
order: 8
metaTitle: Válaszd ki a Kill Teamed — Sector Hungaricus
metaDescription: Nem tudod, melyik Kill Teammel kezdj? Válaszolj néhány kérdésre a játékstílusodról, és megmutatjuk, melyik csapat illik hozzád!
game: kill-team
content_blocks:
  - type: text_block
    style: normal
    content: >-
      Segítünk kiválasztani neked a legjobb csapatot.
  - type: kill_team_chooser
    labels:
      q_experience: Játszottál már Kill Teamet?
      a_experience_new: Nem, ez az első csapatom
      a_experience_played: Van némi tapasztalatom
      a_experience_pro: A legösszetettebb csapatokat kérem
      q_style: Milyen csapatot szeretnél?
      q_size: Hány figurával szeretnél játszani?
      a_size_few: Néhány elit figurával
      a_size_many: Sok figurával
      a_size_horde: Egy egész hordával
      q_boxes: Hány dobozt vagy hajlandó megvenni?
      a_boxes_one: Csak egy dobozt
      q_legal: Versenylegalitás
      a_legal_declassified: Declassified csapatokat is mutasd - a legtöbb versenyen nem használhatóak
      q_faction: Melyik frakció tetszik?
      factions:
        - {value: imperium, label: Imperium}
        - {value: chaos, label: Káosz}
        - {value: xenos, label: Xenos}
        - {value: baseline-human, label: Közönséges ember}
        - {value: space-marine, label: Űrgárdista}
        - {value: astra-militarum, label: Astra Militarum}
        - {value: adepta-sororitas, label: Adepta Sororitas}
        - {value: inquisition, label: Inkvizíció}
        - {value: abhuman, label: Abhumán}
        - {value: mutant, label: Mutáns}
        - {value: adeptus-mechanicus, label: Adeptus Mechanicus}
        - {value: aeldari, label: Aeldari}
        - {value: tyranid, label: Tyranida}
        - {value: genestealer-cult, label: Génorzó szekta}
        - {value: necron, label: Necron}
        - {value: tau, label: T'au Birodalom}
        - {value: votann, label: Votann}
        - {value: ork, label: Ork}
      result_count: "{shown} / {total} csapat"
      reset: Válaszok törlése
      filters_button: Szűrők
      filters_close_label: Szűrők bezárása
      show_results: "{shown} csapat megjelenítése"
      empty_state: Egyik csapat sem felel meg minden válasznak. Változtass meg egy választ, hogy több csapatot láss!
      declassified_separator: Declassified csapatok – a legtöbb versenyen nem használhatóak
      beginner_tag: Kezdőbarát
      pro_tag: Profiknak
      operatives_label: Operatívok
      boxes_label: Szükséges dobozok
      wh40k_badge: WH40k doboz
      wh40k_note: Ezt a csapatot már nem árulják Kill Team dobozként. A figurái Warhammer 40,000 dobozokban kaphatók, de a Kill Team tokeneket nem tartalmazzák.
      discontinued_badge: Megszűnt
      discontinued_note: Ennek a csapatnak a Kill Team doboza már nem kapható, mert megszűnt a gyártása. Még ha van is WH40k doboz, abból hiányzik a Kill Team upgrade keret. Néhány specialistát nem fogsz tudni megépíteni, kitbashelned kell őket.
      styles_label: Játékstílus
      styles:
        - value: melee
          label: Közelharc
          description: Erős közelharcban
        - value: shooting
          label: Lövészet
          description: Erős távolsági lövésben
        - value: combo
          label: Kombó
          description: Az operatívok között sok a szinergia
        - value: mobile
          label: Mozgékony
          description: Gyors mozgás és/vagy egyéb mozgás lehetőségek 
        - value: slow
          label: Lassú
          description: Kevesebbet mozog, mint a többi csapat
        - value: fragile
          label: Sérülékeny
          description: Kevés életerő, gyenge páncél és alacsony túlélőképesség
        - value: tough
          label: Szívós
          description: Sok életerő, jó páncél és magas túlélőképesség
        - value: high-damage
          label: Nagy sebzés
          description: A legtöbb operatív nagy sebzést tud okozni
        - value: control
          label: Kontroll
          description: Korlátozza az ellenfél lehetőségeit, befolyásolja a csatateret
      tier_label: Erősség
      legal_until_label: "Classified {year}. {month} végéig"
      rotates_soon_label: Ez a csapat hamarosan kikerül a versenyjátékból.
      not_legal_label: Legtöbb versenyen nem használható (ndeclassified)
      image_credit: "Festette: {artist}"
      close_label: Csapat részleteinek bezárása
  - type: text_block
    style: small-print
    content: >-
      Nem hivatalos rajongói oldal, a Games Workshop nem támogatja. A Warhammer, a Kill Team és a kapcsolódó jelölések a Games Workshop Ltd. védjegyei. A csapatképek © Games Workshop Ltd., kivéve azokat, amelyeknél a festő neve szerepel.
---
