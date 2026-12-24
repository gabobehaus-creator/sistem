const express = require('express');
const router = express.Router();
const { Room: Rooms, Booking: Bookings, Client: Clients, sequelize } = require('../models');
const { QueryTypes } = require('sequelize');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function generateSqlFromPrompt(prompt) {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
}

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
            const tableName = model.getTableName();
            schemaDescription += `- Table: "${tableName}"\n`;
            for (const [attrName, attr] of Object.entries(model.rawAttributes)) {
                if (!['password', 'token', 'secret'].some(sens => attrName.toLowerCase().includes(sens))) {
                    schemaDescription += `  * "${attrName}" (${attr.type.toString()})\n`;
                }
            }
        }

        const helperRules = `Current date: ${new Date().toISOString().split('T')[0]} (today is December 2026).
Rules for PostgreSQL SQL generation:
1. Enclose all table and column names in double quotes (e.g., "Bookings", "Rooms", "start_date", "end_date") to respect PostgreSQL casing.
2. Difference between DATE/TIMESTAMP dates: The result of subtracting two DATE expressions in PostgreSQL is already an INTEGER. STRICTLY use date subtractions directly. COMPLETELY PROHIBIT using EXTRACT(...) or DATE_PART(...) on date subtractions.
3. Example for monthly nights: (LEAST(end_date::date, '2026-12-31'::date) - GREATEST(start_date::date, '2026-12-01'::date))
4. Only output a valid SELECT statement.
CRITICAL POSTGRESQL RULE: NEVER use EXTRACT(), DATE_PART(), or AGE() anywhere in the query. To count overlapping days in a month, ONLY use integer subtraction between DATE casts: (LEAST(end_date::date, '2026-12-31'::date) - GREATEST(start_date::date, '2026-12-01'::date)).`;

        const fullPrompt = `${schemaDescription}
${helperRules}

User Request: ${prompt}`;

        function sanitizePostgresSql(rawSql) {
            let sql = rawSql.replace(/```sql/gi, '').replace(/```/g, '').trim();
            sql = sql.replace(/;+\s*$/, '');

            // Helper to remove EXTRACT(DAY FROM ...) or DATE_PART('day', ...) using balanced parentheses
            while (true) {
                const match = sql.match(/(?:EXTRACT\s*\(\s*(?:DAY|DAYS)\s+FROM\s*|DATE_PART\s*\(\s*'day'\s*,\s*)/i);
                if (!match) break;

                const startIndex = match.index;
                const openPos = sql.indexOf('(', startIndex);
                if (openPos === -1) break;

                let depth = 1;
                let closePos = -1;
                for (let i = openPos + 1; i < sql.length; i++) {
                    if (sql[i] === '(') depth++;
                    else if (sql[i] === ')') {
                        depth--;
                        if (depth === 0) {
                            closePos = i;
                            break;
                        }
                    }
                }

                if (closePos === -1) break;

                const innerContent = sql.substring(openPos + 1, closePos);
                sql = sql.substring(0, startIndex) + '(' + innerContent + ')' + sql.substring(closePos + 1);
            }

            return sql.trim();
        }

        // Generate SQL using Gemini
        const sql = await generateSqlFromPrompt(fullPrompt);
        let cleanSql = sanitizePostgresSql(sql);

        // Validate that cleanSql doesn't contain any remaining semicolons or forbidden statements
        if (!cleanSql.toUpperCase().startsWith('SELECT') || 
            /INSERT|UPDATE|DELETE|DROP|ALTER|GRANT/i.test(cleanSql) || 
            /;/.test(cleanSql)) {
            return res.status(400).json({ ok: false, message: 'Consulta rechazada por razones de seguridad.' });
        }

        let rows;
        let lastExecutedSql = '';
        try {
            lastExecutedSql = cleanSql;
            rows = await sequelize.query(cleanSql, { type: QueryTypes.SELECT });
        } catch (dbError) {
            console.error('Database query error, attempting self-correction:', dbError.message);
            const correctionPrompt = `${schemaDescription}
The previous SQL query failed with the following error:
Error: ${dbError.message}
Failed SQL: ${cleanSql}

${helperRules}
Only output a valid SELECT statement fixing the error.`;

            const correctedSqlRaw = await generateSqlFromPrompt(correctionPrompt);
            let correctedSql = sanitizePostgresSql(correctedSqlRaw);

            if (!correctedSql.toUpperCase().startsWith('SELECT') || 
                /INSERT|UPDATE|DELETE|DROP|ALTER|GRANT/i.test(correctedSql) || 
                /;/.test(correctedSql)) {
                return res.status(400).json({ ok: false, message: 'Consulta corregida rechazada por razones de seguridad.' });
            }

            lastExecutedSql = correctedSql;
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
        return res.status(500).json({ ok: false, error: error.message, failedSql: lastExecutedSql });
    }
});

module.exports = router;
