const request = require('supertest');
const app = require('../index');

// Mock the pg module so tests don't require a live PostgreSQL database
jest.mock('../pg', () => ({
    query: jest.fn((sql, params, callback) => {
        if (sql.includes('SELECT * FROM users')) {
            const email = params[0];
            if (email === 'test@example.com') {
                const bcrypt = require('bcrypt');
                const hashedPassword = bcrypt.hashSync('password123', 10);
                callback(null, {
                    rows: [{
                        id: 1,
                        name: 'Test User',
                        email: 'test@example.com',
                        password: hashedPassword,
                        auth_type: 'local'
                    }]
                });
            } else {
                callback(null, { rows: [] });
            }
        } else if (sql.includes('INSERT INTO USERS')) {
            callback(null, { rows: [{ id: 1 }] });
        } else {
            callback(null, { rows: [] });
        }
    })
}));

describe('Auth & Login API Integration Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        process.env.JWT_SECRET = 'test_secret_key';
    });

    test('POST /auth/local - should register a new local user successfully', async () => {
        const res = await request(app)
            .post('/auth/local')
            .send({
                name: 'Test User',
                email: 'newuser@example.com',
                password: 'password123'
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('status', 200);
    });

    test('POST /auth/firebase - should register a firebase user successfully', async () => {
        const res = await request(app)
            .post('/auth/firebase')
            .send({
                name: 'Firebase User',
                email: 'firebase@example.com',
                photo_url: 'http://example.com/photo.jpg'
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('status', 200);
    });

    test('POST /login - should login successfully with correct credentials', async () => {
        const res = await request(app)
            .post('/login')
            .send({
                email: 'test@example.com',
                password: 'password123'
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('status', 200);
        expect(res.body).toHaveProperty('name', 'Test User');
        expect(res.headers['set-cookie']).toBeDefined();
    });

    test('POST /login - should fail with incorrect password', async () => {
        const res = await request(app)
            .post('/login')
            .send({
                email: 'test@example.com',
                password: 'wrongpassword'
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('status', 'ERR');
    });
});
