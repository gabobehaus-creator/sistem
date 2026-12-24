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
1. Difference between DATE/TIMESTAMP dates: STRICTLY use (end_date::date - start_date::date) to calculate nights or day differences. COMPLETELY PROHIBIT using EXTRACT(...) or DATE_PART(...) on date subtractions.
2. Only output a valid SELECT statement.

User Request: ${prompt}`;

        // Generate SQL using Gemini
        const sql = await generateSqlFromPrompt(fullPrompt);

        // 1. Clean spaces, trailing semicolons, and sanitize EXTRACT/DATE_PART on date subtractions
        let cleanSql = sql.trim().replace(/;+\s*$/, '');
        cleanSql = cleanSql.replace(/(?:EXTRACT\s*\(\s*(?:DAY|DAYS)\s+FROM\s*|DATE_PART\s*\(\s*'day'\s*,\s*)\s*(\w+)\s*-\s*(\w+)\s*\)/gi, '($1::date - $2::date)');

        // 2. Validate that cleanSql doesn't contain any remaining semicolons or forbidden statements
        if (!cleanSql.toUpperCase().startsWith('SELECT') || 
            /INSERT|UPDATE|DELETE|DROP|ALTER|GRANT/i.test(cleanSql) || 
            /;/.test(cleanSql)) {
            return res.status(400).json({ ok: false, message: 'Consulta rechazada por razones de seguridad.' });
        }

        let rows;
        try {
            rows = await sequelize.query(cleanSql, { type: QueryTypes.SELECT });
        } catch (dbError) {
            console.error('Database query error, attempting self-correction:', dbError.message);
            const correctionPrompt = `${schemaDescription}
The previous SQL query failed with the following error:
Error: ${dbError.message}
Failed SQL: ${cleanSql}

Rules for PostgreSQL SQL generation:
1. STRICTLY use (end_date::date - start_date::date) to calculate nights or day differences. COMPLETELY PROHIBIT using EXTRACT(...) or DATE_PART(...) on date subtractions.
2. Only output a valid SELECT statement fixing the error.`;

            const correctedSqlRaw = await generateSqlFromPrompt(correctionPrompt);
            let correctedSql = correctedSqlRaw.trim().replace(/;+\s*$/, '');
            correctedSql = correctedSql.replace(/(?:EXTRACT\s*\(\s*(?:DAY|DAYS)\s+FROM\s*|DATE_PART\s*\(\s*'day'\s*,\s*)\s*(\w+)\s*-\s*(\w+)\s*\)/gi, '($1::date - $2::date)');

            if (!correctedSql.toUpperCase().startsWith('SELECT') || 
                /INSERT|UPDATE|DELETE|DROP|ALTER|GRANT/i.test(correctedSql) || 
                /;/.test(correctedSql)) {
                return res.status(400).json({ ok: false, message: 'Consulta corregida rechazada por razones de seguridad.' });
            }

            rows = await sequelize.query(correctedSql, { type: QueryTypes.SELECT });
        }
        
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
