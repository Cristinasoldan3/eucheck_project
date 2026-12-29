const { PrismaClient } = require('@prisma/client');

const manufacturer = {
    title: 'Indicii despre identitatea și adresa producătorului',
    keywords: ['adresa producătorului', 'adresa producatorului', 'manufacturer address', 'manufacturer’s address', "manufacturer's address"],
    recommendation: 'Verifică dacă declarația include numele și adresa completă a producătorului sau a reprezentantului autorizat, după caz.'
};

const traceability = {
    title: 'Indicii despre identificarea echipamentului',
    keywords: ['număr de serie', 'numar de serie', 'serial number', 'număr de lot', 'numar de lot', 'batch number', 'model:'],
    recommendation: 'Verifică dacă descrierea și identificatorul permit identificarea fără echivoc a echipamentului declarat.'
};

const catalog = [
    {
        code: '2011/65/EU',
        title: 'RoHS — restricții privind substanțele periculoase',
        category: 3,
        official_url: 'https://eur-lex.europa.eu/eli/dir/2011/65/oj?locale=ro',
        rules: [
            { ...manufacturer, clause_reference: 'Anexa VI, pct. 2' },
            { ...traceability, clause_reference: 'Anexa VI, pct. 1 și 4' },
            {
                clause_reference: 'Anexa VI, pct. 5',
                title: 'Referință la Directiva RoHS în document',
                keywords: ['2011/65/UE', '2011/65/EU'],
                recommendation: 'Verifică dacă declarația identifică explicit Directiva 2011/65/UE și declară conformitatea obiectului identificat.'
            }
        ]
    },
    {
        code: '2014/30/EU',
        title: 'Compatibilitate electromagnetică (EMC)',
        category: 1,
        official_url: 'https://eur-lex.europa.eu/eli/dir/2014/30/oj?locale=ro',
        rules: [
            { ...manufacturer, clause_reference: 'Anexa IV, pct. 2' },
            { ...traceability, clause_reference: 'Anexa IV, pct. 4' },
            {
                clause_reference: 'Anexa IV, pct. 6',
                title: 'Indicii despre standardele sau specificațiile tehnice folosite',
                keywords: ['standarde armonizate', 'harmonised standards', 'specificații tehnice', 'specificatii tehnice', 'technical specifications'],
                recommendation: 'Verifică referințele și datele standardelor armonizate sau ale celorlalte specificații tehnice utilizate.'
            }
        ]
    },
    {
        code: '2014/35/EU',
        title: 'Echipamente electrice de joasă tensiune (LVD)',
        category: 1,
        official_url: 'https://eur-lex.europa.eu/eli/dir/2014/35/oj?locale=ro',
        rules: [
            { ...manufacturer, clause_reference: 'Anexa IV, pct. 2' },
            { ...traceability, clause_reference: 'Anexa IV, pct. 4' },
            {
                clause_reference: 'Anexa IV, pct. 5',
                title: 'Referință la Directiva de joasă tensiune în document',
                keywords: ['2014/35/UE', '2014/35/EU'],
                recommendation: 'Verifică dacă declarația identifică legislația de armonizare aplicabilă echipamentului declarat.'
            }
        ]
    }
];

async function main(prisma) {
    return prisma.$transaction(async (tx) => {
        const summary = [];
        for (const { rules, ...entry } of catalog) {
            const codeRo = entry.code.replace(/\/EU$/, '/UE');
            let standard = await tx.standards.findFirst({
                where: { code: { in: [entry.code, codeRo] } },
                orderBy: { id: 'asc' }
            });
            if (!standard) {
                standard = await tx.standards.create({ data: {
                    ...entry,
                    description: 'Verificări orientative ale declarației UE de conformitate. Auditul caută indicii în textul PDF. Confirmarea cerințelor se face prin examinarea documentului complet.'
                } });
            }
            let added = 0;
            if (standard.is_active && !standard.is_deleted) {
                for (const rule of rules) {
                    const existing = await tx.compliance_rules.findFirst({ where: {
                        standard_id: standard.id,
                        clause_reference: rule.clause_reference,
                        title: rule.title
                    } });
                    if (existing) continue;
                    await tx.compliance_rules.create({ data: { standard_id: standard.id, ...rule, weight: 1 } });
                    added++;
                }
            }
            summary.push({ code: standard.code, added, available: standard.is_active && !standard.is_deleted });
        }
        return summary;
    }, { isolationLevel: 'Serializable', timeout: 30000 });
}

if (require.main === module) {
    const prisma = new PrismaClient();
    main(prisma)
        .then((summary) => console.table(summary))
        .catch((error) => {
            console.error('Importul a eșuat.', error.code || error.errorCode || error.name);
            process.exitCode = 1;
        })
        .finally(() => prisma.$disconnect());
}

module.exports = { main };
