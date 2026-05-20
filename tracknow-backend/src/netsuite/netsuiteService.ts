import axios from 'axios';
import OAuth from 'oauth-1.0a';
import crypto from 'crypto';

const NETSUITE_CONFIG = {
  consumerKey: 'c22de8138dc0843a56489ea63fc71c1fe0281e726880545c38c3469fedac97b5',
  consumerSecret: 'f0f3357ddd7b11bd30ed31b54c6fb8de051874f7d86119af7b92486f03a47044',
  token: '46350e286686dc6bda8c1796115842c8599fccd0d4ffdbd87f2056e0d8582235',
  tokenSecret: 'bd8e2ffdac56a7a047c4474e6340f02a5e3ec685bdda4d6fa4d8e39404f7860c',
  account: 'TSTDRV2750552'
};

function getOAuthHeader(url: string, method: string) {
  const oauth = new OAuth({
    consumer: { key: NETSUITE_CONFIG.consumerKey, secret: NETSUITE_CONFIG.consumerSecret },
    signature_method: 'HMAC-SHA256',
    hash_function(base_string, key) {
      return crypto.createHmac('sha256', key).update(base_string).digest('base64');
    }
  });

  const request_data = {
    url,
    method
  };

  const token = {
    key: NETSUITE_CONFIG.token,
    secret: NETSUITE_CONFIG.tokenSecret
  };

  // Generate OAuth header
  const oauthHeader = oauth.toHeader(oauth.authorize(request_data, token));
  console.log('OAuth Header:', oauthHeader);
  // Add realm manually
  oauthHeader.Authorization = `OAuth realm="${NETSUITE_CONFIG.account}",${oauthHeader.Authorization.replace('OAuth ', '')}`;
  return oauthHeader;
}

export async function getDepartmentsFromNetSuite() {
  const url = `https://${NETSUITE_CONFIG.account.toLowerCase()}.restlets.api.netsuite.com/app/site/hosting/restlet.nl?script=2464&deploy=1&getDepartments=true`;
  console.log('Requesting URL:', url);
  const oauthHeader = getOAuthHeader(url, 'GET');

  const headers = {
    ...oauthHeader,
    'Content-Type': 'application/json'
  };

  try {
    const response = await axios.get(url, { headers });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      console.error('NetSuite API error:', error.response.status, error.response.data);
    } else {
      console.error('NetSuite API error:', error.message);
    }
    throw new Error(error.response?.data?.message || error.message || 'Unknown NetSuite error');
  }
}

export async function sendPRToNetSuite(prData: any) {
  const url = `https://${NETSUITE_CONFIG.account.toLowerCase()}.restlets.api.netsuite.com/app/site/hosting/restlet.nl?script=2429&deploy=1`;
  console.log('POSTing PR to URL:', url);

  const oauthHeader = getOAuthHeader(url, 'POST');

  const headers = {
    ...oauthHeader,
    'Content-Type': 'application/json'
  };

  try {
    const response = await axios.post(url, prData, { headers });
    return response.data;
  } catch (error: any) {
    if (error.response) {
      console.error('NetSuite POST API error:', error.response.status, error.response.data);
    } else {
      console.error('NetSuite POST API error:', error.message);
    }
    throw new Error(error.response?.data?.message || error.message || 'Unknown NetSuite POST error');
  }
}