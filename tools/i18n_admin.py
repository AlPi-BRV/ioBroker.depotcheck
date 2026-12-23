# Erzeugt admin/jsonConfig.json (englische Grundtexte) und admin/i18n/<lang>.json
# Aufruf: python3 tools/i18n_admin.py   (im Adapter-Verzeichnis)
import json, os

LANGS = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn']

# Schlüssel = englischer Text; Werte in der Reihenfolge: de, ru, pt, nl, fr, it, es, pl, uk, zh-cn
T = {
    'Depot': ['Depot', 'Портфель', 'Carteira', 'Portefeuille', 'Portefeuille', 'Portafoglio', 'Cartera', 'Portfel', 'Портфель', '投资组合'],
    'Settings': ['Einstellungen', 'Настройки', 'Definições', 'Instellingen', 'Paramètres', 'Impostazioni', 'Ajustes', 'Ustawienia', 'Налаштування', '设置'],
    'Update interval': ['Abfrage-Intervall', 'Интервал обновления', 'Intervalo de atualização', 'Update-interval', 'Intervalle de mise à jour', 'Intervallo di aggiornamento', 'Intervalo de actualización', 'Interwał aktualizacji', 'Інтервал оновлення', '更新间隔'],
    'every 10 minutes': ['alle 10 Minuten', 'каждые 10 минут', 'a cada 10 minutos', 'elke 10 minuten', 'toutes les 10 minutes', 'ogni 10 minuti', 'cada 10 minutos', 'co 10 minut', 'кожні 10 хвилин', '每 10 分钟'],
    'every 20 minutes': ['alle 20 Minuten', 'каждые 20 минут', 'a cada 20 minutos', 'elke 20 minuten', 'toutes les 20 minutes', 'ogni 20 minuti', 'cada 20 minutos', 'co 20 minut', 'кожні 20 хвилин', '每 20 分钟'],
    'every 30 minutes': ['alle 30 Minuten', 'каждые 30 минут', 'a cada 30 minutos', 'elke 30 minuten', 'toutes les 30 minutes', 'ogni 30 minuti', 'cada 30 minutos', 'co 30 minut', 'кожні 30 хвилин', '每 30 分钟'],
    'every 60 minutes': ['alle 60 Minuten', 'каждые 60 минут', 'a cada 60 minutos', 'elke 60 minuten', 'toutes les 60 minutes', 'ogni 60 minuti', 'cada 60 minutos', 'co 60 minut', 'кожні 60 хвилин', '每 60 分钟'],
    'Prices of the free sources are delayed by about 15 minutes anyway': ['Die Kurse der kostenlosen Quellen sind ohnehin etwa 15 Minuten verzögert', 'Курсы бесплатных источников и так задерживаются примерно на 15 минут', 'As cotações das fontes gratuitas já têm cerca de 15 minutos de atraso', 'Koersen van de gratis bronnen zijn sowieso ongeveer 15 minuten vertraagd', 'Les cours des sources gratuites sont de toute façon retardés d’environ 15 minutes', 'I prezzi delle fonti gratuite sono comunque ritardati di circa 15 minuti', 'Las cotizaciones de las fuentes gratuitas ya tienen unos 15 minutos de retraso', 'Kursy z darmowych źródeł i tak są opóźnione o ok. 15 minut', 'Курси безкоштовних джерел і так затримуються приблизно на 15 хвилин', '免费数据源的价格本身就有约 15 分钟延迟'],
    'Currency of the depot': ['Währung des Depots', 'Валюта портфеля', 'Moeda da carteira', 'Valuta van de portefeuille', 'Devise du portefeuille', 'Valuta del portafoglio', 'Moneda de la cartera', 'Waluta portfela', 'Валюта портфеля', '投资组合币种'],
    'Prices in other currencies (e.g. US shares) are converted': ['Kurse in anderen Währungen (z. B. US-Aktien) werden umgerechnet', 'Курсы в других валютах (напр. акции США) пересчитываются', 'Cotações noutras moedas (p. ex. ações dos EUA) são convertidas', 'Koersen in andere valuta (bv. Amerikaanse aandelen) worden omgerekend', 'Les cours dans d’autres devises (p. ex. actions US) sont convertis', 'I prezzi in altre valute (es. azioni USA) vengono convertiti', 'Las cotizaciones en otras monedas (p. ej. acciones de EE. UU.) se convierten', 'Kursy w innych walutach (np. akcje USA) są przeliczane', 'Курси в інших валютах (напр. акції США) перераховуються', '其他币种（如美股）的价格会被换算'],
    'Preferred exchange for shares and ETFs': ['Bevorzugte Börse für Aktien und ETFs', 'Предпочитаемая биржа для акций и ETF', 'Bolsa preferida para ações e ETFs', 'Voorkeursbeurs voor aandelen en ETF’s', 'Bourse préférée pour actions et ETF', 'Borsa preferita per azioni ed ETF', 'Bolsa preferida para acciones y ETF', 'Preferowana giełda dla akcji i ETF', 'Бажана біржа для акцій і ETF', '股票和 ETF 首选交易所'],
    'If a security is not listed there, the adapter takes another German exchange': ['Ist ein Wert dort nicht gelistet, nimmt der Adapter eine andere deutsche Börse', 'Если бумага там не торгуется, адаптер берёт другую немецкую биржу', 'Se um título não estiver cotado lá, o adaptador usa outra bolsa alemã', 'Als een effect daar niet genoteerd is, neemt de adapter een andere Duitse beurs', 'Si un titre n’y est pas coté, l’adaptateur prend une autre bourse allemande', 'Se un titolo non è quotato lì, l’adattatore usa un’altra borsa tedesca', 'Si un valor no cotiza allí, el adaptador usa otra bolsa alemana', 'Jeśli papier nie jest tam notowany, adapter bierze inną niemiecką giełdę', 'Якщо цінний папір там не торгується, адаптер бере іншу німецьку біржу', '若证券未在该交易所上市，适配器会改用其他德国交易所'],
    'Timeout per request (seconds)': ['Timeout pro Anfrage (Sekunden)', 'Тайм-аут запроса (секунды)', 'Tempo limite por pedido (segundos)', 'Time-out per verzoek (seconden)', "Délai d'attente par requête (secondes)", 'Timeout per richiesta (secondi)', 'Tiempo de espera por solicitud (segundos)', 'Limit czasu na zapytanie (sekundy)', 'Тайм-аут запиту (секунди)', '每次请求超时（秒）'],
    'Create HTML table for VIS (total.html)': ['HTML-Tabelle für VIS erzeugen (total.html)', 'Создавать HTML-таблицу для VIS (total.html)', 'Criar tabela HTML para VIS (total.html)', 'HTML-tabel voor VIS maken (total.html)', 'Créer un tableau HTML pour VIS (total.html)', 'Crea tabella HTML per VIS (total.html)', 'Crear tabla HTML para VIS (total.html)', 'Twórz tabelę HTML dla VIS (total.html)', 'Створювати HTML-таблицю для VIS (total.html)', '为 VIS 生成 HTML 表格（total.html）'],
    'Create formatted JSON table for VIS (total.jsonVis)': ['Formatierte JSON-Tabelle für VIS erzeugen (total.jsonVis)', 'Создавать форматированную JSON-таблицу для VIS (total.jsonVis)', 'Criar tabela JSON formatada para VIS (total.jsonVis)', 'Opgemaakte JSON-tabel voor VIS maken (total.jsonVis)', 'Créer un tableau JSON formaté pour VIS (total.jsonVis)', 'Crea tabella JSON formattata per VIS (total.jsonVis)', 'Crear tabla JSON con formato para VIS (total.jsonVis)', 'Twórz sformatowaną tabelę JSON dla VIS (total.jsonVis)', 'Створювати відформатовану JSON-таблицю для VIS (total.jsonVis)', '为 VIS 生成格式化 JSON 表格（total.jsonVis）'],
    'Column names, numbers with unit and colors already done – for JSON table widgets': ['Spaltennamen, Zahlen mit Einheit und Farben schon fertig – für JSON-Tabellen-Widgets', 'Названия столбцов, числа с единицами и цвета уже готовы – для виджетов JSON-таблиц', 'Nomes das colunas, números com unidade e cores já prontos – para widgets de tabela JSON', 'Kolomnamen, getallen met eenheid en kleuren al klaar – voor JSON-tabelwidgets', 'Noms de colonnes, nombres avec unité et couleurs déjà prêts – pour les widgets de tableau JSON', 'Nomi delle colonne, numeri con unità e colori già pronti – per widget tabella JSON', 'Nombres de columna, números con unidad y colores ya listos – para widgets de tabla JSON', 'Nazwy kolumn, liczby z jednostką i kolory gotowe – dla widżetów tabel JSON', 'Назви стовпців, числа з одиницями та кольори вже готові – для віджетів JSON-таблиць', '列名、带单位的数字和颜色均已就绪 – 适用于 JSON 表格小部件'],
    'Colors as HTML in the cells': ['Farben als HTML in den Zellen', 'Цвета как HTML в ячейках', 'Cores como HTML nas células', 'Kleuren als HTML in de cellen', 'Couleurs en HTML dans les cellules', 'Colori come HTML nelle celle', 'Colores como HTML en las celdas', 'Kolory jako HTML w komórkach', 'Кольори як HTML у клітинках', '单元格中以 HTML 显示颜色'],
    'Switch off if your widget shows the HTML code instead of colors': ['Ausschalten, wenn dein Widget den HTML-Code statt Farben anzeigt', 'Отключите, если виджет показывает HTML-код вместо цветов', 'Desligue se o seu widget mostrar o código HTML em vez das cores', 'Uitschakelen als je widget de HTML-code toont in plaats van kleuren', "Désactivez si votre widget affiche le code HTML au lieu des couleurs", 'Disattiva se il widget mostra il codice HTML invece dei colori', 'Desactívalo si tu widget muestra el código HTML en lugar de colores', 'Wyłącz, jeśli widżet pokazuje kod HTML zamiast kolorów', 'Вимкніть, якщо віджет показує HTML-код замість кольорів', '如果小部件显示 HTML 代码而不是颜色，请关闭'],
    'Total row at the end': ['Summenzeile am Ende', 'Итоговая строка в конце', 'Linha de total no fim', 'Totaalregel aan het einde', 'Ligne de total à la fin', 'Riga del totale alla fine', 'Fila de total al final', 'Wiersz sumy na końcu', 'Рядок підсумку в кінці', '末尾显示合计行'],
    'VIS': ['VIS', 'VIS', 'VIS', 'VIS', 'VIS', 'VIS', 'VIS', 'VIS', 'VIS', 'VIS'],
    'HTML table': ['HTML-Tabelle', 'HTML-таблица', 'Tabela HTML', 'HTML-tabel', 'Tableau HTML', 'Tabella HTML', 'Tabla HTML', 'Tabela HTML', 'HTML-таблиця', 'HTML 表格'],
    'Formatted JSON table': ['Formatierte JSON-Tabelle', 'Форматированная JSON-таблица', 'Tabela JSON formatada', 'Opgemaakte JSON-tabel', 'Tableau JSON formaté', 'Tabella JSON formattata', 'Tabla JSON con formato', 'Sformatowana tabela JSON', 'Відформатована JSON-таблиця', '格式化 JSON 表格'],
    'Additionally separate tables for shares and crypto': ['Zusätzlich getrennte Tabellen für Aktien und Krypto', 'Дополнительно отдельные таблицы для акций и крипто', 'Adicionalmente tabelas separadas para ações e cripto', 'Daarnaast aparte tabellen voor aandelen en crypto', 'En plus, tableaux séparés pour actions et crypto', 'Inoltre tabelle separate per azioni e cripto', 'Además tablas separadas para acciones y cripto', 'Dodatkowo osobne tabele dla akcji i krypto', 'Додатково окремі таблиці для акцій і крипто', '另外为股票和加密货币生成单独的表格'],
    'total.jsonVisStocks and total.jsonVisCrypto, each with its own total row': ['total.jsonVisStocks und total.jsonVisCrypto, jeweils mit eigener Summenzeile', 'total.jsonVisStocks и total.jsonVisCrypto, каждая со своей итоговой строкой', 'total.jsonVisStocks e total.jsonVisCrypto, cada uma com a sua linha de total', 'total.jsonVisStocks en total.jsonVisCrypto, elk met eigen totaalregel', 'total.jsonVisStocks et total.jsonVisCrypto, chacun avec sa ligne de total', 'total.jsonVisStocks e total.jsonVisCrypto, ciascuna con la propria riga del totale', 'total.jsonVisStocks y total.jsonVisCrypto, cada una con su fila de total', 'total.jsonVisStocks i total.jsonVisCrypto, każda z własnym wierszem sumy', 'total.jsonVisStocks і total.jsonVisCrypto, кожна з власним рядком підсумку', 'total.jsonVisStocks 和 total.jsonVisCrypto，各自带合计行'],
    'Columns': ['Spalten', 'Столбцы', 'Colunas', 'Kolommen', 'Colonnes', 'Colonne', 'Columnas', 'Kolumny', 'Стовпці', '列'],
    'Bold needs "Colors as HTML in the cells".': ['Fett braucht „Farben als HTML in den Zellen“.', 'Для жирного шрифта нужно «Цвета как HTML в ячейках».', 'Negrito requer «Cores como HTML nas células».', 'Vet vereist „Kleuren als HTML in de cellen”.', 'Le gras nécessite « Couleurs en HTML dans les cellules ».', 'Il grassetto richiede «Colori come HTML nelle celle».', 'La negrita requiere «Colores como HTML en las celdas».', 'Pogrubienie wymaga „Kolory jako HTML w komórkach”.', 'Жирний шрифт потребує «Кольори як HTML у клітинках».', '粗体需要启用“单元格中以 HTML 显示颜色”。'],
    'show': ['anzeigen', 'показывать', 'mostrar', 'tonen', 'afficher', 'mostra', 'mostrar', 'pokaż', 'показувати', '显示'],
    'bold': ['fett', 'жирный', 'negrito', 'vet', 'gras', 'grassetto', 'negrita', 'pogrubienie', 'жирний', '粗体'],
    'Name': ['Name', 'Название', 'Nome', 'Naam', 'Nom', 'Nome', 'Nombre', 'Nazwa', 'Назва', '名称'],
    'Type': ['Art', 'Тип', 'Tipo', 'Soort', 'Type', 'Tipo', 'Tipo', 'Rodzaj', 'Тип', '类型'],
    'Price': ['Kurs', 'Курс', 'Cotação', 'Koers', 'Cours', 'Prezzo', 'Cotización', 'Kurs', 'Курс', '价格'],
    'Value': ['Wert', 'Стоимость', 'Valor', 'Waarde', 'Valeur', 'Valore', 'Valor', 'Wartość', 'Вартість', '市值'],
    'Today': ['Heute', 'Сегодня', 'Hoje', 'Vandaag', "Aujourd'hui", 'Oggi', 'Hoy', 'Dziś', 'Сьогодні', '今日'],
    'Profit/loss': ['Gewinn/Verlust', 'Прибыль/убыток', 'Lucro/prejuízo', 'Winst/verlies', 'Gain/perte', 'Utile/perdita', 'Ganancia/pérdida', 'Zysk/strata', 'Прибуток/збиток', '盈亏'],
    'Profit/loss in %': ['Gewinn/Verlust in %', 'Прибыль/убыток в %', 'Lucro/prejuízo em %', 'Winst/verlies in %', 'Gain/perte en %', 'Utile/perdita in %', 'Ganancia/pérdida en %', 'Zysk/strata w %', 'Прибуток/збиток у %', '盈亏 %'],
    'Sort by': ['Sortieren nach', 'Сортировать по', 'Ordenar por', 'Sorteren op', 'Trier par', 'Ordina per', 'Ordenar por', 'Sortuj według', 'Сортувати за', '排序依据'],
    'Order of the configuration': ['Reihenfolge der Konfiguration', 'Порядок в настройках', 'Ordem da configuração', 'Volgorde van de configuratie', 'Ordre de la configuration', 'Ordine della configurazione', 'Orden de la configuración', 'Kolejność z konfiguracji', 'Порядок у налаштуваннях', '按配置顺序'],
    'Descending (largest first)': ['Absteigend (größter zuerst)', 'По убыванию (сначала наибольший)', 'Decrescente (maior primeiro)', 'Aflopend (grootste eerst)', 'Décroissant (le plus grand d’abord)', 'Decrescente (prima il più grande)', 'Descendente (el mayor primero)', 'Malejąco (największy najpierw)', 'За спаданням (спочатку найбільший)', '降序（最大在前）'],
    'Sort shares and crypto together': ['Aktien und Krypto gemeinsam sortieren', 'Сортировать акции и крипто вместе', 'Ordenar ações e cripto juntas', 'Aandelen en crypto samen sorteren', 'Trier actions et crypto ensemble', 'Ordina azioni e cripto insieme', 'Ordenar acciones y cripto juntas', 'Sortuj akcje i krypto razem', 'Сортувати акції та крипто разом', '股票和加密货币一起排序'],
    'Otherwise shares first, then crypto – each sorted': ['Sonst erst Aktien, dann Krypto – jeweils sortiert', 'Иначе сначала акции, потом крипто – каждая группа отсортирована', 'Caso contrário, primeiro ações, depois cripto – cada uma ordenada', 'Anders eerst aandelen, dan crypto – elk gesorteerd', 'Sinon d’abord les actions, puis la crypto – chacune triée', 'Altrimenti prima le azioni, poi le cripto – ciascuna ordinata', 'Si no, primero acciones y luego cripto – cada una ordenada', 'W przeciwnym razie najpierw akcje, potem krypto – każde posortowane', 'Інакше спочатку акції, потім крипто – кожна група відсортована', '否则先股票后加密货币，各自排序'],
    'Today (amount)': ['Heute (Betrag)', 'Сегодня (сумма)', 'Hoje (valor)', 'Vandaag (bedrag)', 'Aujourd’hui (montant)', 'Oggi (importo)', 'Hoy (importe)', 'Dziś (kwota)', 'Сьогодні (сума)', '今日（金额）'],
    'CoinGecko (crypto prices)': ['CoinGecko (Kryptokurse)', 'CoinGecko (курсы криптовалют)', 'CoinGecko (cotações de cripto)', 'CoinGecko (cryptokoersen)', 'CoinGecko (cours des cryptos)', 'CoinGecko (prezzi cripto)', 'CoinGecko (cotizaciones cripto)', 'CoinGecko (kursy kryptowalut)', 'CoinGecko (курси криптовалют)', 'CoinGecko（加密货币价格）'],
    'CoinGecko Demo API key (optional, free)': ['CoinGecko Demo-API-Key (optional, kostenlos)', 'Demo API-ключ CoinGecko (необязательно, бесплатно)', 'Chave Demo API do CoinGecko (opcional, gratuita)', 'CoinGecko Demo-API-sleutel (optioneel, gratis)', 'Clé API Demo CoinGecko (facultative, gratuite)', 'Chiave Demo API di CoinGecko (facoltativa, gratuita)', 'Clave Demo API de CoinGecko (opcional, gratuita)', 'Klucz Demo API CoinGecko (opcjonalnie, bezpłatny)', 'Demo API-ключ CoinGecko (необов’язково, безкоштовно)', 'CoinGecko Demo API 密钥（可选，免费）'],
    'Works without key, but the public access is shared and often limited. With a free key: 10,000 requests per month – the adapter needs only one per update.': ['Geht auch ohne Key, der öffentliche Zugang wird aber geteilt und ist oft knapp. Mit kostenlosem Key: 10.000 Abfragen im Monat – der Adapter braucht nur eine pro Abruf.', 'Работает и без ключа, но публичный доступ общий и часто ограничен. С бесплатным ключом: 10 000 запросов в месяц – адаптеру нужен один на обновление.', 'Funciona sem chave, mas o acesso público é partilhado e muitas vezes limitado. Com chave gratuita: 10 000 pedidos por mês – o adaptador precisa só de um por atualização.', 'Werkt ook zonder sleutel, maar de openbare toegang wordt gedeeld en is vaak beperkt. Met gratis sleutel: 10.000 verzoeken per maand – de adapter heeft er één per update nodig.', 'Fonctionne sans clé, mais l’accès public est partagé et souvent limité. Avec une clé gratuite : 10 000 requêtes par mois – l’adaptateur n’en utilise qu’une par mise à jour.', 'Funziona anche senza chiave, ma l’accesso pubblico è condiviso e spesso limitato. Con chiave gratuita: 10.000 richieste al mese – l’adattatore ne usa una per aggiornamento.', 'Funciona sin clave, pero el acceso público es compartido y a menudo limitado. Con clave gratuita: 10 000 solicitudes al mes; el adaptador usa solo una por actualización.', 'Działa bez klucza, ale publiczny dostęp jest współdzielony i często ograniczony. Z darmowym kluczem: 10 000 zapytań miesięcznie – adapter potrzebuje jednego na aktualizację.', 'Працює й без ключа, але публічний доступ спільний і часто обмежений. З безкоштовним ключем: 10 000 запитів на місяць – адаптеру потрібен один на оновлення.', '无密钥也可使用，但公共访问是共享的且常受限。使用免费密钥：每月 10,000 次请求——适配器每次更新只需一次。'],
    'Get a free Demo API key at CoinGecko': ['Kostenlosen Demo-API-Key bei CoinGecko holen', 'Получить бесплатный Demo API-ключ на CoinGecko', 'Obter chave Demo API gratuita no CoinGecko', 'Gratis Demo-API-sleutel bij CoinGecko aanvragen', 'Obtenir une clé API Demo gratuite chez CoinGecko', 'Ottieni una chiave Demo API gratuita su CoinGecko', 'Obtener una clave Demo API gratuita en CoinGecko', 'Pobierz darmowy klucz Demo API w CoinGecko', 'Отримати безкоштовний Demo API-ключ на CoinGecko', '在 CoinGecko 获取免费 Demo API 密钥'],
    'Only prices are read. The adapter has no access to a bank or broker account. Not an investment advice; prices may be delayed or wrong.': ['Es werden nur Kurse gelesen. Der Adapter hat keinen Zugriff auf ein Bank- oder Brokerkonto. Keine Anlageberatung; Kurse können verzögert oder falsch sein.', 'Читаются только курсы. Адаптер не имеет доступа к банковскому или брокерскому счёту. Не является инвестиционной рекомендацией; курсы могут быть задержаны или неверны.', 'Só são lidas cotações. O adaptador não tem acesso a nenhuma conta bancária ou de corretora. Não é aconselhamento de investimento; as cotações podem estar atrasadas ou erradas.', 'Er worden alleen koersen gelezen. De adapter heeft geen toegang tot een bank- of brokerrekening. Geen beleggingsadvies; koersen kunnen vertraagd of fout zijn.', 'Seuls les cours sont lus. L’adaptateur n’a accès à aucun compte bancaire ou de courtier. Pas un conseil en investissement ; les cours peuvent être retardés ou erronés.', 'Vengono letti solo i prezzi. L’adattatore non ha accesso a conti bancari o di broker. Non è una consulenza finanziaria; i prezzi possono essere ritardati o errati.', 'Solo se leen cotizaciones. El adaptador no tiene acceso a ninguna cuenta bancaria o de bróker. No es asesoramiento de inversión; las cotizaciones pueden estar retrasadas o ser erróneas.', 'Odczytywane są tylko kursy. Adapter nie ma dostępu do konta bankowego ani maklerskiego. To nie jest porada inwestycyjna; kursy mogą być opóźnione lub błędne.', 'Зчитуються лише курси. Адаптер не має доступу до банківського чи брокерського рахунку. Не є інвестиційною порадою; курси можуть бути затримані або хибні.', '仅读取价格。适配器无法访问任何银行或券商账户。不构成投资建议；价格可能延迟或有误。'],
    'Shares & ETFs': ['Aktien & ETFs', 'Акции и ETF', 'Ações e ETFs', 'Aandelen & ETF’s', 'Actions & ETF', 'Azioni ed ETF', 'Acciones y ETF', 'Akcje i ETF', 'Акції та ETF', '股票和 ETF'],
    'One row per security. ISIN is enough (e.g. IE00B4L5Y983); the WKN is only for your overview. Quantity and purchase price per unit are optional – without quantity only the price is shown. Decimal comma or point both work.': ['Eine Zeile pro Wertpapier. Die ISIN reicht (z. B. IE00B4L5Y983); die WKN dient nur deiner Übersicht. Stückzahl und Kaufkurs je Stück sind optional – ohne Stückzahl wird nur der Kurs angezeigt. Dezimalkomma oder -punkt gehen beide.', 'Одна строка на бумагу. Достаточно ISIN (напр. IE00B4L5Y983); WKN только для обзора. Количество и цена покупки за единицу необязательны – без количества показывается только курс. Можно запятую или точку.', 'Uma linha por título. Basta o ISIN (p. ex. IE00B4L5Y983); o WKN é só para a sua visão geral. Quantidade e preço de compra por unidade são opcionais – sem quantidade só é mostrada a cotação. Vírgula ou ponto decimal funcionam.', 'Eén rij per effect. ISIN is genoeg (bv. IE00B4L5Y983); de WKN is alleen voor je overzicht. Aantal en aankoopkoers per stuk zijn optioneel – zonder aantal wordt alleen de koers getoond. Decimale komma of punt werken allebei.', 'Une ligne par titre. L’ISIN suffit (p. ex. IE00B4L5Y983) ; le WKN sert seulement d’aperçu. Quantité et prix d’achat unitaire sont facultatifs – sans quantité, seul le cours est affiché. Virgule ou point décimal fonctionnent.', 'Una riga per titolo. Basta l’ISIN (es. IE00B4L5Y983); il WKN serve solo come riferimento. Quantità e prezzo di acquisto unitario sono facoltativi – senza quantità viene mostrato solo il prezzo. Virgola o punto decimale vanno bene.', 'Una fila por valor. Basta el ISIN (p. ej. IE00B4L5Y983); el WKN es solo para tu resumen. Cantidad y precio de compra por unidad son opcionales; sin cantidad solo se muestra la cotización. Sirven coma o punto decimal.', 'Jeden wiersz na papier. Wystarczy ISIN (np. IE00B4L5Y983); WKN służy tylko do przeglądu. Ilość i cena zakupu za sztukę są opcjonalne – bez ilości pokazywany jest tylko kurs. Działa przecinek i kropka dziesiętna.', 'Один рядок на цінний папір. Достатньо ISIN (напр. IE00B4L5Y983); WKN лише для огляду. Кількість і ціна купівлі за одиницю необов’язкові – без кількості показується лише курс. Можна кому або крапку.', '每行一个证券。填 ISIN 即可（如 IE00B4L5Y983）；WKN 仅供你自己查看。数量和单位买入价可选——不填数量则只显示价格。小数点用逗号或句点均可。'],
    'Active': ['Aktiv', 'Активно', 'Ativo', 'Actief', 'Actif', 'Attivo', 'Activo', 'Aktywne', 'Активно', '启用'],
    'Name (optional)': ['Name (optional)', 'Название (необязательно)', 'Nome (opcional)', 'Naam (optioneel)', 'Nom (facultatif)', 'Nome (facoltativo)', 'Nombre (opcional)', 'Nazwa (opcjonalnie)', 'Назва (необов’язково)', '名称（可选）'],
    'empty = name from the exchange': ['leer = Name von der Börse', 'пусто = название с биржи', 'vazio = nome da bolsa', 'leeg = naam van de beurs', 'vide = nom de la bourse', 'vuoto = nome dalla borsa', 'vacío = nombre de la bolsa', 'puste = nazwa z giełdy', 'порожньо = назва з біржі', '留空 = 使用交易所名称'],
    'ISIN': ['ISIN', 'ISIN', 'ISIN', 'ISIN', 'ISIN', 'ISIN', 'ISIN', 'ISIN', 'ISIN', 'ISIN'],
    'WKN': ['WKN', 'WKN', 'WKN', 'WKN', 'WKN', 'WKN', 'WKN', 'WKN', 'WKN', 'WKN'],
    'only needed without ISIN': ['nur nötig ohne ISIN', 'нужен только без ISIN', 'só necessário sem ISIN', 'alleen nodig zonder ISIN', 'seulement nécessaire sans ISIN', 'serve solo senza ISIN', 'solo necesario sin ISIN', 'potrzebny tylko bez ISIN', 'потрібен лише без ISIN', '仅在没有 ISIN 时需要'],
    'Quantity': ['Stückzahl', 'Количество', 'Quantidade', 'Aantal', 'Quantité', 'Quantità', 'Cantidad', 'Ilość', 'Кількість', '数量'],
    'Purchase price per unit': ['Kaufkurs je Stück', 'Цена покупки за единицу', 'Preço de compra por unidade', 'Aankoopkoers per stuk', "Prix d'achat unitaire", 'Prezzo di acquisto unitario', 'Precio de compra por unidad', 'Cena zakupu za sztukę', 'Ціна купівлі за одиницю', '单位买入价'],
    'in the currency of the depot; average price if bought several times': ['in der Währung des Depots; bei mehreren Käufen der Durchschnittskurs', 'в валюте портфеля; при нескольких покупках – средняя цена', 'na moeda da carteira; preço médio se comprado várias vezes', 'in de valuta van de portefeuille; gemiddelde koers bij meerdere aankopen', 'dans la devise du portefeuille ; prix moyen en cas de plusieurs achats', 'nella valuta del portafoglio; prezzo medio se acquistato più volte', 'en la moneda de la cartera; precio medio si se compró varias veces', 'w walucie portfela; średnia cena przy kilku zakupach', 'у валюті портфеля; середня ціна при кількох купівлях', '以投资组合币种计；多次买入时填平均价'],
    'Yahoo symbol (optional)': ['Yahoo-Kürzel (optional)', 'Тикер Yahoo (необязательно)', 'Símbolo Yahoo (opcional)', 'Yahoo-symbool (optioneel)', 'Symbole Yahoo (facultatif)', 'Simbolo Yahoo (facoltativo)', 'Símbolo de Yahoo (opcional)', 'Symbol Yahoo (opcjonalnie)', 'Тікер Yahoo (необов’язково)', 'Yahoo 代码（可选）'],
    'e.g. EUNL.DE – only if the ISIN is not found or you want a different exchange': ['z. B. EUNL.DE – nur, wenn die ISIN nicht gefunden wird oder du eine andere Börse willst', 'напр. EUNL.DE – только если ISIN не найден или нужна другая биржа', 'p. ex. EUNL.DE – só se o ISIN não for encontrado ou quiser outra bolsa', 'bv. EUNL.DE – alleen als de ISIN niet gevonden wordt of je een andere beurs wilt', 'p. ex. EUNL.DE – seulement si l’ISIN n’est pas trouvé ou pour une autre bourse', 'es. EUNL.DE – solo se l’ISIN non viene trovato o si vuole un’altra borsa', 'p. ej. EUNL.DE – solo si no se encuentra el ISIN o quieres otra bolsa', 'np. EUNL.DE – tylko gdy ISIN nie zostanie znaleziony lub chcesz inną giełdę', 'напр. EUNL.DE – лише якщо ISIN не знайдено або потрібна інша біржа', '如 EUNL.DE——仅在找不到 ISIN 或想用其他交易所时填写'],
    'Crypto': ['Krypto', 'Крипто', 'Cripto', 'Crypto', 'Crypto', 'Cripto', 'Cripto', 'Krypto', 'Крипто', '加密货币'],
    'One row per coin. The symbol is enough (e.g. BTC, ETH, SOL). If several coins share a symbol, the biggest one is taken – then enter the CoinGecko id (e.g. bitcoin) to be sure.': ['Eine Zeile pro Coin. Das Kürzel reicht (z. B. BTC, ETH, SOL). Teilen sich mehrere Coins ein Kürzel, wird der größte genommen – dann zur Sicherheit die CoinGecko-ID eintragen (z. B. bitcoin).', 'Одна строка на монету. Достаточно тикера (напр. BTC, ETH, SOL). Если тикер у нескольких монет, берётся крупнейшая – для надёжности укажите id CoinGecko (напр. bitcoin).', 'Uma linha por moeda. Basta o símbolo (p. ex. BTC, ETH, SOL). Se várias moedas partilham o símbolo, é usada a maior – para ter certeza, indique o id do CoinGecko (p. ex. bitcoin).', 'Eén rij per munt. Het symbool is genoeg (bv. BTC, ETH, SOL). Delen meerdere munten een symbool, dan wordt de grootste genomen – vul voor de zekerheid de CoinGecko-id in (bv. bitcoin).', 'Une ligne par jeton. Le symbole suffit (p. ex. BTC, ETH, SOL). Si plusieurs jetons partagent un symbole, le plus gros est pris – indiquez alors l’id CoinGecko (p. ex. bitcoin).', 'Una riga per moneta. Basta il simbolo (es. BTC, ETH, SOL). Se più monete condividono un simbolo, viene presa la più grande – per sicurezza indica l’id CoinGecko (es. bitcoin).', 'Una fila por moneda. Basta el símbolo (p. ej. BTC, ETH, SOL). Si varias monedas comparten símbolo, se toma la mayor; para asegurarte, indica el id de CoinGecko (p. ej. bitcoin).', 'Jeden wiersz na monetę. Wystarczy symbol (np. BTC, ETH, SOL). Gdy kilka monet ma ten sam symbol, brana jest największa – dla pewności podaj id CoinGecko (np. bitcoin).', 'Один рядок на монету. Достатньо тікера (напр. BTC, ETH, SOL). Якщо тікер мають кілька монет, береться найбільша – для певності вкажіть id CoinGecko (напр. bitcoin).', '每行一个币。填代码即可（如 BTC、ETH、SOL）。若多个币共用同一代码，会选市值最大的——为保险起见可填 CoinGecko id（如 bitcoin）。'],
    'Symbol': ['Kürzel', 'Тикер', 'Símbolo', 'Symbool', 'Symbole', 'Simbolo', 'Símbolo', 'Symbol', 'Тікер', '代码'],
    'CoinGecko id (optional)': ['CoinGecko-ID (optional)', 'id CoinGecko (необязательно)', 'id do CoinGecko (opcional)', 'CoinGecko-id (optioneel)', 'id CoinGecko (facultatif)', 'id CoinGecko (facoltativo)', 'id de CoinGecko (opcional)', 'id CoinGecko (opcjonalnie)', 'id CoinGecko (необов’язково)', 'CoinGecko id（可选）'],
    'e.g. bitcoin – from the address of the coin page at coingecko.com': ['z. B. bitcoin – aus der Adresse der Coin-Seite auf coingecko.com', 'напр. bitcoin – из адреса страницы монеты на coingecko.com', 'p. ex. bitcoin – do endereço da página da moeda em coingecko.com', 'bv. bitcoin – uit het adres van de muntpagina op coingecko.com', 'p. ex. bitcoin – depuis l’adresse de la page du jeton sur coingecko.com', 'es. bitcoin – dall’indirizzo della pagina della moneta su coingecko.com', 'p. ej. bitcoin – de la dirección de la página de la moneda en coingecko.com', 'np. bitcoin – z adresu strony monety na coingecko.com', 'напр. bitcoin – з адреси сторінки монети на coingecko.com', '如 bitcoin——取自 coingecko.com 上该币页面的网址'],
}

EXCHANGES = [
    ('GER', 'Xetra'), ('FRA', 'Frankfurt'), ('STU', 'Stuttgart'), ('MUN', 'München'), ('BER', 'Berlin'),
    ('DUS', 'Düsseldorf'), ('HAM', 'Hamburg'), ('HAN', 'Hannover'), ('VIE', 'Wien'), ('EBS', 'SIX Swiss Exchange'),
    ('AMS', 'Euronext Amsterdam'), ('PAR', 'Euronext Paris'), ('LSE', 'London'), ('US', 'USA (NYSE/Nasdaq)'),
]
# Börsennamen sind Eigennamen → in allen Sprachen gleich
for _, name in EXCHANGES:
    T.setdefault(name, [name] * 10)
for cur in ['EUR (€)', 'USD ($)', 'CHF', 'GBP (£)']:
    T.setdefault(cur, [cur] * 10)

FULL = {'xs': 12, 'sm': 12, 'md': 12, 'lg': 12, 'xl': 12}
LABEL_W = {'xs': 12, 'sm': 12, 'md': 6, 'lg': 4, 'xl': 4}


def W(**kw):
    return {**LABEL_W, **kw}


config = {
    'i18n': True,
    'type': 'tabs',
    'items': {
        'tabMain': {
            'type': 'panel',
            'label': 'Depot',
            'items': {
                'hdrSettings': {'type': 'header', 'text': 'Settings', 'size': 3},
                'interval': W(type='select', label='Update interval', help='Prices of the free sources are delayed by about 15 minutes anyway', options=[
                    {'label': 'every 10 minutes', 'value': 10},
                    {'label': 'every 20 minutes', 'value': 20},
                    {'label': 'every 30 minutes', 'value': 30},
                    {'label': 'every 60 minutes', 'value': 60},
                ]),
                'currency': W(type='select', label='Currency of the depot', help='Prices in other currencies (e.g. US shares) are converted', options=[
                    {'label': 'EUR (€)', 'value': 'EUR'},
                    {'label': 'USD ($)', 'value': 'USD'},
                    {'label': 'CHF', 'value': 'CHF'},
                    {'label': 'GBP (£)', 'value': 'GBP'},
                ]),
                'exchange': W(type='select', label='Preferred exchange for shares and ETFs', help='If a security is not listed there, the adapter takes another German exchange',
                              options=[{'label': name, 'value': code} for code, name in EXCHANGES]),
                'timeout': W(type='number', label='Timeout per request (seconds)', min=3, max=120, newLine=True),
                'hdrCg': {'type': 'header', 'text': 'CoinGecko (crypto prices)', 'size': 3},
                'cgApiKey': W(type='password', label='CoinGecko Demo API key (optional, free)', repeat=False, visible=True,
                              help='Works without key, but the public access is shared and often limited. With a free key: 10,000 requests per month – the adapter needs only one per update.'),
                'cgLink': {'type': 'staticLink', 'text': 'Get a free Demo API key at CoinGecko', 'href': 'https://www.coingecko.com/en/developers/dashboard', 'newLine': True, 'button': False, **FULL},
                'disclaimer': {'type': 'staticText', 'text': 'Only prices are read. The adapter has no access to a bank or broker account. Not an investment advice; prices may be delayed or wrong.', 'newLine': True, 'style': {'marginTop': 16, 'opacity': 0.8}, **FULL},
                '_donate': {'type': 'staticImage', 'src': 'coffee.png', 'href': 'https://buymeacoffee.com/alpi_brv', 'newLine': True,
                            'style': {'width': 200, 'height': 50, 'display': 'block', 'marginLeft': 'auto', 'marginTop': 16, 'marginRight': 8, 'marginBottom': 16, 'cursor': 'pointer'},
                            'xs': 12, 'sm': 6, 'md': 6, 'lg': 6, 'xl': 6},
                '_paypal': {'type': 'staticImage', 'src': 'paypal.png', 'href': 'https://paypal.me/AlPiBRV',
                            'style': {'width': 200, 'height': 50, 'display': 'block', 'marginLeft': 8, 'marginTop': 16, 'marginRight': 'auto', 'marginBottom': 16, 'cursor': 'pointer'},
                            'xs': 12, 'sm': 6, 'md': 6, 'lg': 6, 'xl': 6},
            },
        },
        'tabStocks': {
            'type': 'panel',
            'label': 'Shares & ETFs',
            'items': {
                'hintStocks': {'type': 'staticText', 'text': 'One row per security. ISIN is enough (e.g. IE00B4L5Y983); the WKN is only for your overview. Quantity and purchase price per unit are optional – without quantity only the price is shown. Decimal comma or point both work.', **FULL},
                'stocks': {
                    'type': 'table', 'newLine': True, **FULL,
                    'items': [
                        {'type': 'checkbox', 'attr': 'active', 'title': 'Active', 'width': '6%', 'default': True},
                        {'type': 'text', 'attr': 'name', 'title': 'Name (optional)', 'tooltip': 'empty = name from the exchange', 'width': '20%', 'filter': True, 'sort': True},
                        {'type': 'text', 'attr': 'isin', 'title': 'ISIN', 'width': '15%', 'filter': True},
                        {'type': 'text', 'attr': 'wkn', 'title': 'WKN', 'tooltip': 'only needed without ISIN', 'width': '10%'},
                        {'type': 'text', 'attr': 'quantity', 'title': 'Quantity', 'width': '12%'},
                        {'type': 'text', 'attr': 'buyPrice', 'title': 'Purchase price per unit', 'tooltip': 'in the currency of the depot; average price if bought several times', 'width': '15%'},
                        {'type': 'text', 'attr': 'symbol', 'title': 'Yahoo symbol (optional)', 'tooltip': 'e.g. EUNL.DE – only if the ISIN is not found or you want a different exchange', 'width': '15%'},
                    ],
                },
            },
        },
        'tabCrypto': {
            'type': 'panel',
            'label': 'Crypto',
            'items': {
                'hintCrypto': {'type': 'staticText', 'text': 'One row per coin. The symbol is enough (e.g. BTC, ETH, SOL). If several coins share a symbol, the biggest one is taken – then enter the CoinGecko id (e.g. bitcoin) to be sure.', **FULL},
                'crypto': {
                    'type': 'table', 'newLine': True, **FULL,
                    'items': [
                        {'type': 'checkbox', 'attr': 'active', 'title': 'Active', 'width': '6%', 'default': True},
                        {'type': 'text', 'attr': 'name', 'title': 'Name (optional)', 'tooltip': 'empty = name from the exchange', 'width': '20%', 'filter': True, 'sort': True},
                        {'type': 'text', 'attr': 'symbol', 'title': 'Symbol', 'width': '12%', 'filter': True},
                        {'type': 'text', 'attr': 'quantity', 'title': 'Quantity', 'width': '15%'},
                        {'type': 'text', 'attr': 'buyPrice', 'title': 'Purchase price per unit', 'tooltip': 'in the currency of the depot; average price if bought several times', 'width': '17%'},
                        {'type': 'text', 'attr': 'coinId', 'title': 'CoinGecko id (optional)', 'tooltip': 'e.g. bitcoin – from the address of the coin page at coingecko.com', 'width': '20%'},
                    ],
                },
            },
        },
        'tabVis': {
            'type': 'panel',
            'label': 'VIS',
            'items': {
                'hdrHtml': {'type': 'header', 'text': 'HTML table', 'size': 3},
                'html': {'type': 'checkbox', 'label': 'Create HTML table for VIS (total.html)', 'default': True, **FULL},
                'hdrJson': {'type': 'header', 'text': 'Formatted JSON table', 'size': 3},
                'jsonVis': {'type': 'checkbox', 'label': 'Create formatted JSON table for VIS (total.jsonVis)', 'help': 'Column names, numbers with unit and colors already done – for JSON table widgets', 'default': True, 'newLine': True, 'xs': 12, 'sm': 12, 'md': 6, 'lg': 6, 'xl': 6},
                'jsonVisSplit': {'type': 'checkbox', 'label': 'Additionally separate tables for shares and crypto', 'help': 'total.jsonVisStocks and total.jsonVisCrypto, each with its own total row', 'default': False, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 12, 'md': 6, 'lg': 6, 'xl': 6},
                'jsonVisColors': {'type': 'checkbox', 'label': 'Colors as HTML in the cells', 'help': 'Switch off if your widget shows the HTML code instead of colors', 'default': True, 'hidden': 'data.jsonVis === false', 'newLine': True, 'xs': 12, 'sm': 12, 'md': 6, 'lg': 6, 'xl': 6},
                'jsonVisTotal': {'type': 'checkbox', 'label': 'Total row at the end', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 12, 'md': 6, 'lg': 6, 'xl': 6},
                'jsonVisSort': {'type': 'select', 'label': 'Sort by', 'default': '', 'hidden': 'data.jsonVis === false', 'newLine': True, 'xs': 12, 'sm': 12, 'md': 4, 'lg': 4, 'xl': 4, 'options': [
                    {'label': 'Order of the configuration', 'value': ''},
                    {'label': 'Name', 'value': 'name'},
                    {'label': 'Quantity', 'value': 'qty'},
                    {'label': 'Price', 'value': 'price'},
                    {'label': 'Value', 'value': 'value'},
                    {'label': 'Today (amount)', 'value': 'dayValue'},
                    {'label': 'Today', 'value': 'day'},
                    {'label': 'Profit/loss', 'value': 'profit'},
                    {'label': 'Profit/loss in %', 'value': 'profitPercent'},
                ]},
                'jsonVisSortDesc': {'type': 'checkbox', 'label': 'Descending (largest first)', 'default': False, 'hidden': "data.jsonVis === false || !data.jsonVisSort", 'xs': 12, 'sm': 12, 'md': 4, 'lg': 4, 'xl': 4},
                'jsonVisSortMixed': {'type': 'checkbox', 'label': 'Sort shares and crypto together', 'help': 'Otherwise shares first, then crypto – each sorted', 'default': False, 'hidden': "data.jsonVis === false || !data.jsonVisSort", 'xs': 12, 'sm': 12, 'md': 4, 'lg': 4, 'xl': 4},
                'hdrCols': {'type': 'header', 'text': 'Columns', 'size': 4, 'hidden': 'data.jsonVis === false'},
                'hintCols': {'type': 'staticText', 'text': 'Bold needs "Colors as HTML in the cells".', 'hidden': 'data.jsonVis === false', **FULL},
                'visLabel_name': {'type': 'staticText', 'text': 'Name', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_name': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_name': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || data.visShow_name === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_kind': {'type': 'staticText', 'text': 'Type', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_kind': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_kind': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || data.visShow_kind === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_qty': {'type': 'staticText', 'text': 'Quantity', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_qty': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_qty': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || data.visShow_qty === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_price': {'type': 'staticText', 'text': 'Price', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_price': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_price': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || data.visShow_price === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_value': {'type': 'staticText', 'text': 'Value', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_value': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_value': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || data.visShow_value === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_dayValue': {'type': 'staticText', 'text': 'Today (amount)', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_dayValue': {'type': 'checkbox', 'label': 'show', 'default': False, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_dayValue': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || !data.visShow_dayValue', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_day': {'type': 'staticText', 'text': 'Today', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_day': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_day': {'type': 'checkbox', 'label': 'bold', 'default': False, 'hidden': 'data.jsonVis === false || data.visShow_day === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_profit': {'type': 'staticText', 'text': 'Profit/loss', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_profit': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_profit': {'type': 'checkbox', 'label': 'bold', 'default': True, 'hidden': 'data.jsonVis === false || data.visShow_profit === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visLabel_profitPercent': {'type': 'staticText', 'text': 'Profit/loss in %', 'newLine': True, 'hidden': 'data.jsonVis === false', 'style': {'paddingTop': 12}, 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visShow_profitPercent': {'type': 'checkbox', 'label': 'show', 'default': True, 'hidden': 'data.jsonVis === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
                'visBold_profitPercent': {'type': 'checkbox', 'label': 'bold', 'default': True, 'hidden': 'data.jsonVis === false || data.visShow_profitPercent === false', 'xs': 12, 'sm': 4, 'md': 3, 'lg': 2, 'xl': 2},
            },
        },
    },
}

# Prüfen, dass jeder Text übersetzt ist
used = set()


def collect(o):
    if isinstance(o, dict):
        for k in ('label', 'text', 'help', 'placeholder', 'title', 'tooltip'):
            if isinstance(o.get(k), str):
                used.add(o[k])
        for v in o.values():
            collect(v)
    elif isinstance(o, list):
        for v in o:
            collect(v)


collect(config)
missing = sorted(u for u in used if u not in T)
if missing:
    raise SystemExit('Fehlende Übersetzungen:\n' + '\n'.join(missing))
bad = [k for k, v in T.items() if len(v) != len(LANGS) - 1]
if bad:
    raise SystemExit('Falsche Anzahl Übersetzungen:\n' + '\n'.join(bad))

base = os.path.join(os.path.dirname(__file__), '..', 'admin')
os.makedirs(os.path.join(base, 'i18n'), exist_ok=True)
with open(os.path.join(base, 'jsonConfig.json'), 'w', encoding='utf-8') as f:
    json.dump(config, f, indent=2, ensure_ascii=False)
    f.write('\n')
for i, lang in enumerate(LANGS):
    out = {k: (k if lang == 'en' else v[i - 1]) for k, v in sorted(T.items()) if k in used}
    with open(os.path.join(base, 'i18n', f'{lang}.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
        f.write('\n')
print(f'{len(used)} Texte, {len(LANGS)} Sprachen')
