router.post('/generate', async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ ok: false, message: 'Prompt is required' });
        }

        // Generate SQL using Gemini (assuming geminiService or similar is used)
        const sql = await generateSqlFromPrompt(prompt);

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
