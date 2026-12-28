// src/models/index.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// --- Definición de Modelos ---

const Room = sequelize.define('Room', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    category: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'standard' },
    price: { type: DataTypes.REAL, allowNull: false, defaultValue: 0.0 },
    clean_status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'clean' }
}, { tableName: 'rooms', timestamps: false });

const Booking = sequelize.define('Booking', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    room_id: { type: DataTypes.INTEGER, allowNull: false },
    
    // Mantenemos client_name para clientes individuales o el nombre del contacto
    client_name: { type: DataTypes.TEXT, allowNull: false }, 
    source_channel: { type: DataTypes.TEXT, allowNull: true, defaultValue: 'booking', validate: { isIn: [['booking', 'expedia', 'whatsapp', 'walk-in', 'referidos']] } },
    // client_id ahora es OPCIONAL (allowNull: true por defecto)
    client_id: { 
        type: DataTypes.INTEGER,
        allowNull: true, // Importante: Permitir valores NULL
        references: {
            model: 'clients',
            key: 'id',
        }
    },

    start_date: { type: DataTypes.TEXT, allowNull: false },
    end_date: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false },
    price_per_night: { type: DataTypes.REAL, allowNull: false, defaultValue: 0.0 },
    email: { type: DataTypes.TEXT, allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
    time_slot: { // Nuevo campo para la franja horaria
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: 'full-day', // Por defecto, una reserva ocupa todo el día
        validate: {
            isIn: [['full-day', 'morning', 'afternoon']] // Valores permitidos
        }
    },
    // Ocupación
    adults: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    children: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    children_ages: { type: DataTypes.TEXT, allowNull: true },
    babies: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    bed_config: { type: DataTypes.TEXT, allowNull: true },
    // Titular y Acompañantes
    document_number: { type: DataTypes.TEXT, allowNull: true },
    nationality: { type: DataTypes.TEXT, allowNull: true },
    whatsapp: { type: DataTypes.TEXT, allowNull: true },
    companions: { type: DataTypes.TEXT, allowNull: true },
    // Extras
    eta: { type: DataTypes.TEXT, allowNull: true },
    parking_requested: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    license_plate: { type: DataTypes.TEXT, allowNull: true },
    pets: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    special_requests: { type: DataTypes.TEXT, allowNull: true },
    // Facturación y Seña
    invoice_type: { type: DataTypes.TEXT, allowNull: true, defaultValue: 'B' },
    tax_id: { type: DataTypes.TEXT, allowNull: true },
    business_name: { type: DataTypes.TEXT, allowNull: true },
    fiscal_address: { type: DataTypes.TEXT, allowNull: true },
    payment_method: { type: DataTypes.TEXT, allowNull: true },
    total_amount: { type: DataTypes.REAL, allowNull: true },
    deposit_amount: { type: DataTypes.REAL, allowNull: false, defaultValue: 0.0 },
    balance_due: { type: DataTypes.REAL, allowNull: false, defaultValue: 0.0 },
    external_id: { type: DataTypes.TEXT, allowNull: true, unique: true }

}, { tableName: 'bookings', timestamps: false });

// src/models/index.js (Modificado)

// ... otras definiciones de modelos ...

const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.TEXT, allowNull: false, unique: true },
    email: { // Añadimos email como identificador adicional
        type: DataTypes.TEXT,
        allowNull: true, // Puede ser nulo por ahora si no todos lo tienen
        unique: true,
        validate: { isEmail: true }
    },
    password: { type: DataTypes.TEXT, allowNull: false },
    role: { // Campo para definir el rol del usuario
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: 'operador', // Rol por defecto
        validate: {
            isIn: [['admin', 'supervisor', 'operador', 'limpieza']] // Roles permitidos
        }
    },
    is_active: { // Para el "Baja" lógica del ABM (borrado suave)
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
    }
}, { tableName: 'users', timestamps: false });

// ... el resto de relaciones y exportaciones ...

const Consumption = sequelize.define('Consumption', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    amount: { type: DataTypes.REAL, allowNull: false },
    date: { type: DataTypes.TEXT, allowNull: false },
    
}, { tableName: 'consumptions', timestamps: false });

const Invoice = sequelize.define('Invoice', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    invoice_number: { type: DataTypes.TEXT, allowNull: false, unique: true },
    issue_date: { type: DataTypes.TEXT, allowNull: false },
    total_amount: { type: DataTypes.REAL, allowNull: false },
    details: { type: DataTypes.TEXT },
    payment_method: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Contado' },
}, { tableName: 'invoices', timestamps: false });

const Employee = sequelize.define('Employee', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    role: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'Operador' },
    monthly_salary: { type: DataTypes.REAL, allowNull: false }
}, { tableName: 'employees', timestamps: false });

const Shift = sequelize.define('Shift', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    employee_id: { type: DataTypes.INTEGER, allowNull: false },
    shift_date: { type: DataTypes.TEXT, allowNull: false },
    shift_type: { type: DataTypes.TEXT, allowNull: false },
}, { tableName: 'shifts', timestamps: false });

const Expense = sequelize.define('Expense', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    description: { type: DataTypes.TEXT, allowNull: false },
    amount: { type: DataTypes.REAL, allowNull: false },
    date: { type: DataTypes.TEXT, allowNull: false },
    category: { type: DataTypes.TEXT, allowNull: false },
}, { tableName: 'expenses', timestamps: false });

const Client = sequelize.define('Client', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    cuit_cuil: { type: DataTypes.TEXT, allowNull: false, unique: true }, // CUIT/CUIL único
    invoice_type: { 
        type: DataTypes.TEXT, 
        allowNull: false, 
        defaultValue: 'B',
        validate: {
            isIn: [['A', 'B', 'C', 'T']] // Validación para asegurar tipos válidos
        }
    }
}, { tableName: 'clients', timestamps: false });

const MinibarProduct = sequelize.define('MinibarProduct', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    price: { type: DataTypes.REAL, allowNull: false, defaultValue: 0.0 },
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
}, { tableName: 'minibar_products', timestamps: false });

const MinibarConsumption = sequelize.define('MinibarConsumption', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    booking_id: { type: DataTypes.INTEGER, allowNull: false },
    minibar_product_id: { type: DataTypes.INTEGER, allowNull: false },
    quantity_consumed: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    unit_price: { type: DataTypes.REAL, allowNull: false }, // Precio al momento del consumo
    date_consumed: { type: DataTypes.TEXT, allowNull: false },
}, { tableName: 'minibar_consumptions', timestamps: false });

const Attendance = sequelize.define('Attendance', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users', // Nombre de la tabla de usuarios en minúscula
            key: 'id',
        },
        onDelete: 'CASCADE',
    },
    timestamp: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
    action_type: {
        type: DataTypes.ENUM('IN', 'OUT'),
        allowNull: false,
    },
    device: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'MOBILE', // O 'WEB' si también se permite desde la web
    },
}, {
    tableName: 'attendances',
    timestamps: false, // No usamos createdAt/updatedAt para este modelo
    indexes: [
        {
            fields: ['user_id', 'timestamp']
        }
    ]
});

// --- Definición de Relaciones (Foreign Keys) ---
Booking.belongsTo(Room, { foreignKey: 'room_id' });
Room.hasMany(Booking, { foreignKey: 'room_id' });
Consumption.belongsTo(Booking, { foreignKey: 'booking_id' });
Booking.hasMany(Consumption, { foreignKey: 'booking_id' });
Invoice.belongsTo(Booking, { foreignKey: 'booking_id' });
Booking.hasOne(Invoice, { foreignKey: 'booking_id' });
Shift.belongsTo(Employee, { foreignKey: 'employee_id' });
Employee.hasMany(Shift, { foreignKey: 'employee_id' });
Booking.belongsTo(Client, { foreignKey: 'client_id' });
Client.hasMany(Booking, { foreignKey: 'client_id' });

// Nuevas relaciones para Minibar
MinibarConsumption.belongsTo(Booking, { foreignKey: 'booking_id' });
Booking.hasMany(MinibarConsumption, { foreignKey: 'booking_id' });
MinibarConsumption.belongsTo(MinibarProduct, { foreignKey: 'minibar_product_id' });
MinibarProduct.hasMany(MinibarConsumption, { foreignKey: 'minibar_product_id' });

// Relaciones para Asistencia
Attendance.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(Attendance, { foreignKey: 'user_id' });


module.exports = {
    sequelize,
    Room,
    Booking,
    User,
    Consumption,
    Invoice,
    Employee,
    Shift,
    Expense,
    Client,
    MinibarProduct,         // Nuevo modelo
    MinibarConsumption,      // Nuevo modelo
    Attendance
};
