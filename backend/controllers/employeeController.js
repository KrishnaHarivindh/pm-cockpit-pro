const pool = require("../config/db");

exports.getEmployees = async (req, res) => {
  try {
    const employees = await pool.query(`
      SELECT id, full_name, designation, department
      FROM employees
      ORDER BY full_name ASC
    `);
    res.json(employees.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch employees" });
  }
};
