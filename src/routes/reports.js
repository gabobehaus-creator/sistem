router.post('/generate', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ ok: false, message: 'Prompt is required' });
        }

        // Build schema description with real data types for Sequelize models
        const models = { Rooms, Bookings, Clients };
        let schemaDescription = 'PostgreSQL database schema:\n';
        for (const [modelName, model] of Object.entries(models)) {
            schemaDescription += `- Table: ${modelName}\n`;
            for (const [attrName, attr] of Object.entries(model.rawAttributes)) {
                if (!['password', 'token', 'secret'].some(sens => attrName.toLowerCase().includes(sens))) {
                    schemaDescription += `  * ${attrName} (${attr.type.toString()})\n`;
                }
            }
        }

        const fullPrompt = `${schemaDescription}
Rules for PostgreSQL SQL generation:
1. Difference between DATE dates: In PostgreSQL, subtracting two DATE columns (end_date - start_date) directly returns an INTEGER representing the number of days/nights. NEVER wrap this subtraction in EXTRACT(...) or DATE_PART(...) (which causes the error function date_part(unknown, integer) does not exist).
2. If date columns are TIMESTAMP: Use EXTRACT(EPOCH FROM (end_date - start_date)) / 86400 to get days, or cast to date with (end_date::date - start_date::date).
3. Only output a valid SELECT statement.

User Request: ${prompt}`;

        // Generate SQL using Gemini
        const sql = await generateSqlFromPrompt(fullPrompt);

        // 1. Clean spaces and trailing semicolons
        const cleanSql = sql.trim().replace(/;+\s*$/, '');

        // 2. Validate that cleanSql doesn't contain any remaining semicolons or forbidden statements
        if (!cleanSql.toUpperCase().startsWith('SELECT') || 
            /INSERT|UPDATE|DELETE|DROP|ALTER|GRANT/i.test(cleanSql) || 
            /;/.test(cleanSql)) {
            return res.status(400).json({ ok: false, message: 'Consulta rechazada por razones de seguridad.' });
        }

        const rows = await sequelize.query(cleanSql, { type: QueryTypes.SELECT });
        
        return res.json({
            ok: true,
            summary: 'Reporte generado con éxito',
            columns: rows.length > 0 ? Object.keys(rows[0]) : [],
            rows
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ ok: false, message: error.message });
    }
});
