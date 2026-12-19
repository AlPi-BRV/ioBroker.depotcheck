'use strict';

/*
 * Data point definitions with names in all 11 ioBroker languages.
 * Order of the names: en, de, ru, pt, nl, fr, it, es, pl, uk, zh-cn
 * unit 'money' is replaced by the currency of the depot (e.g. €), '%' stays.
 */

const LANGS = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];

/**
 * @param {string[]} a names in LANGS order
 * @returns {Record<string, string>} ioBroker name object
 */
function n(a) {
    return Object.fromEntries(LANGS.map((l, i) => [l, a[i]]));
}

/** Top level channels */
const TOP = {
    stocks: n([
        'Shares, ETFs and funds',
        'Aktien, ETFs und Fonds',
        'Акции, ETF и фонды',
        'Ações, ETFs e fundos',
        'Aandelen, ETF’s en fondsen',
        'Actions, ETF et fonds',
        'Azioni, ETF e fondi',
        'Acciones, ETF y fondos',
        'Akcje, ETF i fundusze',
        'Акції, ETF і фонди',
        '股票、ETF 和基金',
    ]),
    crypto: n([
        'Crypto currencies',
        'Kryptowährungen',
        'Криптовалюты',
        'Criptomoedas',
        'Cryptovaluta',
        'Cryptomonnaies',
        'Criptovalute',
        'Criptomonedas',
        'Kryptowaluty',
        'Криптовалюти',
        '加密货币',
    ]),
    total: n([
        'Whole depot',
        'Gesamtes Depot',
        'Весь портфель',
        'Carteira total',
        'Totale portefeuille',
        'Portefeuille total',
        'Portafoglio totale',
        'Cartera total',
        'Cały portfel',
        'Весь портфель',
        '整个投资组合',
    ]),
};

/** States of one position (share/ETF or coin) */
const POSITION_STATES = {
    name: {
        type: 'string',
        role: 'text',
        names: ['Name', 'Name', 'Название', 'Nome', 'Naam', 'Nom', 'Nome', 'Nombre', 'Nazwa', 'Назва', '名称'],
    },
    symbol: {
        type: 'string',
        role: 'text',
        names: [
            'Symbol',
            'Kürzel',
            'Тикер',
            'Símbolo',
            'Symbool',
            'Symbole',
            'Simbolo',
            'Símbolo',
            'Symbol',
            'Тікер',
            '代码',
        ],
    },
    exchange: {
        type: 'string',
        role: 'text',
        stocksOnly: true,
        names: [
            'Exchange',
            'Börse',
            'Биржа',
            'Bolsa',
            'Beurs',
            'Bourse',
            'Borsa',
            'Bolsa',
            'Giełda',
            'Біржа',
            '交易所',
        ],
    },
    currency: {
        type: 'string',
        role: 'text',
        stocksOnly: true,
        names: [
            'Currency at the exchange',
            'Währung an der Börse',
            'Валюта на бирже',
            'Moeda na bolsa',
            'Valuta op de beurs',
            'Devise à la bourse',
            'Valuta in borsa',
            'Moneda en la bolsa',
            'Waluta na giełdzie',
            'Валюта на біржі',
            '交易所币种',
        ],
    },
    price: {
        type: 'number',
        role: 'value.price',
        unit: 'money',
        names: ['Price', 'Kurs', 'Курс', 'Cotação', 'Koers', 'Cours', 'Prezzo', 'Cotización', 'Kurs', 'Курс', '价格'],
    },
    changePercent: {
        type: 'number',
        role: 'value',
        unit: '%',
        names: [
            'Change today / 24 h',
            'Veränderung heute / 24 h',
            'Изменение за день / 24 ч',
            'Variação hoje / 24 h',
            'Verandering vandaag / 24 u',
            'Variation du jour / 24 h',
            'Variazione oggi / 24 h',
            'Variación hoy / 24 h',
            'Zmiana dziś / 24 h',
            'Зміна за день / 24 год',
            '今日 / 24 小时涨跌',
        ],
    },
    quantity: {
        type: 'number',
        role: 'value',
        names: [
            'Quantity',
            'Stückzahl',
            'Количество',
            'Quantidade',
            'Aantal',
            'Quantité',
            'Quantità',
            'Cantidad',
            'Ilość',
            'Кількість',
            '数量',
        ],
    },
    value: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Value',
            'Wert',
            'Стоимость',
            'Valor',
            'Waarde',
            'Valeur',
            'Valore',
            'Valor',
            'Wartość',
            'Вартість',
            '市值',
        ],
    },
    change: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Change of value today / 24 h',
            'Wertänderung heute / 24 h',
            'Изменение стоимости за день / 24 ч',
            'Variação do valor hoje / 24 h',
            'Waardeverandering vandaag / 24 u',
            'Variation de valeur du jour / 24 h',
            'Variazione del valore oggi / 24 h',
            'Variación del valor hoy / 24 h',
            'Zmiana wartości dziś / 24 h',
            'Зміна вартості за день / 24 год',
            '今日 / 24 小时市值变化',
        ],
    },
    buyPrice: {
        type: 'number',
        role: 'value.price',
        unit: 'money',
        names: [
            'Purchase price per unit',
            'Kaufkurs je Stück',
            'Цена покупки за единицу',
            'Preço de compra por unidade',
            'Aankoopkoers per stuk',
            "Prix d'achat unitaire",
            'Prezzo di acquisto unitario',
            'Precio de compra por unidad',
            'Cena zakupu za sztukę',
            'Ціна купівлі за одиницю',
            '单位买入价',
        ],
    },
    cost: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Purchase value',
            'Kaufwert',
            'Стоимость покупки',
            'Valor de compra',
            'Aankoopwaarde',
            "Valeur d'achat",
            'Valore di acquisto',
            'Valor de compra',
            'Wartość zakupu',
            'Вартість купівлі',
            '买入总额',
        ],
    },
    profit: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Profit / loss',
            'Gewinn / Verlust',
            'Прибыль / убыток',
            'Lucro / prejuízo',
            'Winst / verlies',
            'Gain / perte',
            'Guadagno / perdita',
            'Ganancia / pérdida',
            'Zysk / strata',
            'Прибуток / збиток',
            '盈亏',
        ],
    },
    profitPercent: {
        type: 'number',
        role: 'value',
        unit: '%',
        names: [
            'Profit / loss in percent',
            'Gewinn / Verlust in Prozent',
            'Прибыль / убыток в процентах',
            'Lucro / prejuízo em percentagem',
            'Winst / verlies in procent',
            'Gain / perte en pourcentage',
            'Guadagno / perdita in percentuale',
            'Ganancia / pérdida en porcentaje',
            'Zysk / strata w procentach',
            'Прибуток / збиток у відсотках',
            '盈亏百分比',
        ],
    },
    time: {
        type: 'number',
        role: 'value.time',
        names: [
            'Time of the price',
            'Zeitpunkt des Kurses',
            'Время курса',
            'Hora da cotação',
            'Tijdstip van de koers',
            'Heure du cours',
            'Ora del prezzo',
            'Hora de la cotización',
            'Czas kursu',
            'Час курсу',
            '价格时间',
        ],
    },
    error: {
        type: 'string',
        role: 'text',
        def: '',
        names: ['Error', 'Fehler', 'Ошибка', 'Erro', 'Fout', 'Erreur', 'Errore', 'Error', 'Błąd', 'Помилка', '错误'],
    },
};

/** States of the whole depot (channel total) */
const TOTAL_STATES = {
    value: POSITION_STATES.value,
    change: POSITION_STATES.change,
    changePercent: POSITION_STATES.changePercent,
    cost: POSITION_STATES.cost,
    profit: POSITION_STATES.profit,
    profitPercent: POSITION_STATES.profitPercent,
    stocksValue: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Value of shares, ETFs and funds',
            'Wert Aktien, ETFs und Fonds',
            'Стоимость акций, ETF и фондов',
            'Valor de ações, ETFs e fundos',
            'Waarde aandelen, ETF’s en fondsen',
            'Valeur des actions, ETF et fonds',
            'Valore di azioni, ETF e fondi',
            'Valor de acciones, ETF y fondos',
            'Wartość akcji, ETF i funduszy',
            'Вартість акцій, ETF і фондів',
            '股票、ETF 和基金市值',
        ],
    },
    stocksChange: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Shares & ETFs: change today',
            'Aktien & ETFs: Wertänderung heute',
            'Акции и ETF: изменение сегодня',
            'Ações e ETFs: variação hoje',
            'Aandelen & ETF’s: verandering vandaag',
            'Actions & ETF : variation aujourd’hui',
            'Azioni ed ETF: variazione oggi',
            'Acciones y ETF: variación hoy',
            'Akcje i ETF: zmiana dziś',
            'Акції та ETF: зміна сьогодні',
            '股票和 ETF：今日变动',
        ],
    },
    stocksChangePercent: {
        type: 'number',
        role: 'value',
        unit: '%',
        names: [
            'Shares & ETFs: change today in %',
            'Aktien & ETFs: Veränderung heute in %',
            'Акции и ETF: изменение сегодня в %',
            'Ações e ETFs: variação hoje em %',
            'Aandelen & ETF’s: verandering vandaag in %',
            'Actions & ETF : variation aujourd’hui en %',
            'Azioni ed ETF: variazione oggi in %',
            'Acciones y ETF: variación hoy en %',
            'Akcje i ETF: zmiana dziś w %',
            'Акції та ETF: зміна сьогодні у %',
            '股票和 ETF：今日变动 %',
        ],
    },
    cryptoValue: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Value of crypto currencies',
            'Wert Kryptowährungen',
            'Стоимость криптовалют',
            'Valor das criptomoedas',
            'Waarde cryptovaluta',
            'Valeur des cryptomonnaies',
            'Valore delle criptovalute',
            'Valor de las criptomonedas',
            'Wartość kryptowalut',
            'Вартість криптовалют',
            '加密货币市值',
        ],
    },
    cryptoChange: {
        type: 'number',
        role: 'value',
        unit: 'money',
        names: [
            'Crypto: change in 24 h',
            'Krypto: Wertänderung 24 h',
            'Крипто: изменение за 24 ч',
            'Cripto: variação em 24 h',
            'Crypto: verandering in 24 u',
            'Crypto : variation sur 24 h',
            'Cripto: variazione in 24 h',
            'Cripto: variación en 24 h',
            'Krypto: zmiana w 24 h',
            'Крипто: зміна за 24 год',
            '加密货币：24 小时变动',
        ],
    },
    cryptoChangePercent: {
        type: 'number',
        role: 'value',
        unit: '%',
        names: [
            'Crypto: change in 24 h in %',
            'Krypto: Veränderung 24 h in %',
            'Крипто: изменение за 24 ч в %',
            'Cripto: variação em 24 h em %',
            'Crypto: verandering in 24 u in %',
            'Crypto : variation sur 24 h en %',
            'Cripto: variazione in 24 h in %',
            'Cripto: variación en 24 h en %',
            'Krypto: zmiana w 24 h w %',
            'Крипто: зміна за 24 год у %',
            '加密货币：24 小时变动 %',
        ],
    },
    json: {
        type: 'string',
        role: 'json',
        def: '[]',
        names: [
            'Table as JSON',
            'Tabelle als JSON',
            'Таблица в JSON',
            'Tabela em JSON',
            'Tabel als JSON',
            'Tableau en JSON',
            'Tabella in JSON',
            'Tabla en JSON',
            'Tabela jako JSON',
            'Таблиця у JSON',
            'JSON 表格',
        ],
    },
    jsonVis: {
        type: 'string',
        role: 'json',
        def: '[]',
        names: [
            'Table as JSON, formatted (for VIS)',
            'Tabelle als JSON, formatiert (für VIS)',
            'Таблица в JSON, отформатированная (для VIS)',
            'Tabela em JSON, formatada (para VIS)',
            'Tabel als JSON, opgemaakt (voor VIS)',
            'Tableau en JSON, formaté (pour VIS)',
            'Tabella in JSON, formattata (per VIS)',
            'Tabla en JSON, con formato (para VIS)',
            'Tabela jako JSON, sformatowana (dla VIS)',
            'Таблиця у JSON, відформатована (для VIS)',
            'JSON 表格，已格式化（用于 VIS）',
        ],
    },
    jsonVisStocks: {
        type: 'string',
        role: 'json',
        def: '[]',
        names: [
            'Table as JSON, formatted, shares & ETFs only (for VIS)',
            'Tabelle als JSON, formatiert, nur Aktien & ETFs (für VIS)',
            'Таблица в JSON, отформатированная, только акции и ETF (для VIS)',
            'Tabela em JSON, formatada, só ações e ETFs (para VIS)',
            'Tabel als JSON, opgemaakt, alleen aandelen & ETF’s (voor VIS)',
            'Tableau en JSON, formaté, actions & ETF seulement (pour VIS)',
            'Tabella in JSON, formattata, solo azioni ed ETF (per VIS)',
            'Tabla en JSON, con formato, solo acciones y ETF (para VIS)',
            'Tabela jako JSON, sformatowana, tylko akcje i ETF (dla VIS)',
            'Таблиця у JSON, відформатована, лише акції та ETF (для VIS)',
            'JSON 表格，已格式化，仅股票和 ETF（用于 VIS）',
        ],
    },
    jsonVisCrypto: {
        type: 'string',
        role: 'json',
        def: '[]',
        names: [
            'Table as JSON, formatted, crypto only (for VIS)',
            'Tabelle als JSON, formatiert, nur Krypto (für VIS)',
            'Таблица в JSON, отформатированная, только крипто (для VIS)',
            'Tabela em JSON, formatada, só cripto (para VIS)',
            'Tabel als JSON, opgemaakt, alleen crypto (voor VIS)',
            'Tableau en JSON, formaté, crypto seulement (pour VIS)',
            'Tabella in JSON, formattata, solo cripto (per VIS)',
            'Tabla en JSON, con formato, solo cripto (para VIS)',
            'Tabela jako JSON, sformatowana, tylko krypto (dla VIS)',
            'Таблиця у JSON, відформатована, лише крипто (для VIS)',
            'JSON 表格，已格式化，仅加密货币（用于 VIS）',
        ],
    },
    html: {
        type: 'string',
        role: 'html',
        def: '',
        names: [
            'Table as HTML (for VIS)',
            'Tabelle als HTML (für VIS)',
            'Таблица в HTML (для VIS)',
            'Tabela em HTML (para VIS)',
            'Tabel als HTML (voor VIS)',
            'Tableau en HTML (pour VIS)',
            'Tabella in HTML (per VIS)',
            'Tabla en HTML (para VIS)',
            'Tabela jako HTML (dla VIS)',
            'Таблиця у HTML (для VIS)',
            'HTML 表格（用于 VIS）',
        ],
    },
};

const CURRENCY_SIGN = { EUR: '€', USD: '$', CHF: 'CHF', GBP: '£' };

/**
 * ioBroker common for a definition.
 *
 * @param {any} def definition
 * @param {string} currency depot currency (for the unit)
 * @returns {ioBroker.StateCommon} common
 */
function common(def, currency) {
    const c = {
        name: n(def.names),
        type: def.type,
        role: def.role,
        read: true,
        write: false,
    };
    if (def.unit === 'money') {
        c.unit = CURRENCY_SIGN[currency] || currency;
    } else if (def.unit) {
        c.unit = def.unit;
    }
    if (def.def !== undefined) {
        c.def = def.def;
    }
    return c;
}

module.exports = { POSITION_STATES, TOTAL_STATES, TOP, common, LANGS, CURRENCY_SIGN };
