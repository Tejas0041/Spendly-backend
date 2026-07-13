const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const User = require('./src/models/User');

async function test() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/spendly');
    console.log('Connected to MongoDB');

    const user = await User.findOne();
    if (!user) {
      console.log('No user found');
      process.exit(0);
    }
    console.log('User found:', user.email);

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: '1h'
    });

    console.log('Generated token:', token);
    
    // Test fetch locally
    const http = require('http');
    const options = {
      hostname: 'localhost',
      port: process.env.PORT || 3000,
      path: '/api/v1/users/profile',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        console.log('Profile route response status:', res.statusCode);
        console.log('Profile response body:', data);
        
        // Now test analytics route
        const analyticsOptions = {
          hostname: 'localhost',
          port: process.env.PORT || 3000,
          path: '/api/v1/users/analytics?startDate=2026-07-01&endDate=2026-07-31',
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        };
        
        const analyticsReq = http.request(analyticsOptions, (analyticsRes) => {
          let analyticsData = '';
          analyticsRes.on('data', (chunk) => {
            analyticsData += chunk;
          });
          analyticsRes.on('end', () => {
            console.log('Analytics route response status:', analyticsRes.statusCode);
            console.log('Analytics response body:', analyticsData);
            process.exit(0);
          });
        });
        analyticsReq.on('error', (err) => {
          console.error('Analytics Request error:', err);
          process.exit(1);
        });
        analyticsReq.end();
      });
    });

    req.on('error', (err) => {
      console.error('Profile Request error:', err);
      process.exit(1);
    });

    req.end();
  } catch (err) {
    console.error('Test error:', err);
    process.exit(1);
  }
}

test();
