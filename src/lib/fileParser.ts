import * as XLSX from 'xlsx';
import { Recipient } from '@/types/batch';

export interface ParseResult {
  success: boolean;
  data: Recipient[];
  errors: string[];
  warnings: string[];
}

const generateId = () => Math.random().toString(36).substring(2, 11);

const normalizePhoneNumber = (phone: string): string => {
  // Remove all non-digit characters except +
  let normalized = phone.toString().replace(/[^\d+]/g, '');
  
  // Ensure E.164 format starts with +
  if (!normalized.startsWith('+')) {
    // If it's a long number, assume it includes country code
    if (normalized.length >= 10) {
      normalized = '+' + normalized;
    }
  }
  
  return normalized;
};

const validatePhoneNumber = (phone: string): boolean => {
  // E.164 format: + followed by 7-15 digits
  const e164Regex = /^\+[1-9]\d{6,14}$/;
  return e164Regex.test(phone);
};

const detectRegion = (phone: string): string => {
  if (phone.startsWith('+1')) return 'US';
  if (phone.startsWith('+91')) return 'IN';
  if (phone.startsWith('+44')) return 'GB';
  if (phone.startsWith('+49')) return 'DE';
  if (phone.startsWith('+33')) return 'FR';
  if (phone.startsWith('+61')) return 'AU';
  if (phone.startsWith('+81')) return 'JP';
  if (phone.startsWith('+55')) return 'BR';
  if (phone.startsWith('+52')) return 'MX';
  if (phone.startsWith('+48')) return 'PL';
  if (phone.startsWith('+34')) return 'ES';
  if (phone.startsWith('+39')) return 'IT';
  if (phone.startsWith('+31')) return 'NL';
  if (phone.startsWith('+65')) return 'SG';
  return 'US'; // Default
};

export const parseFile = async (file: File): Promise<ParseResult> => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const data: Recipient[] = [];

  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { 
      defval: '' 
    });

    if (jsonData.length === 0) {
      errors.push('The file appears to be empty or has no valid data rows.');
      return { success: false, data: [], errors, warnings };
    }

    // Check for required phone_number column
    const firstRow = jsonData[0];
    const headers = Object.keys(firstRow);
    const phoneColumn = headers.find(h => 
      h.toLowerCase().replace(/[_\s]/g, '') === 'phonenumber' ||
      h.toLowerCase() === 'phone' ||
      h.toLowerCase() === 'phone_number'
    );

    if (!phoneColumn) {
      errors.push('Required column "phone_number" not found. Please ensure your file has a column named "phone_number", "phone", or "phonenumber".');
      return { success: false, data: [], errors, warnings };
    }

    // Find name and region columns
    const nameColumn = headers.find(h => 
      h.toLowerCase() === 'name' ||
      h.toLowerCase() === 'recipient_name' ||
      h.toLowerCase() === 'recipientname'
    );

    const regionColumn = headers.find(h => 
      h.toLowerCase() === 'region' ||
      h.toLowerCase() === 'country' ||
      h.toLowerCase() === 'country_code'
    );

    // Process each row
    jsonData.forEach((row, index) => {
      const rowNum = index + 2; // Account for header row
      const rawPhone = String(row[phoneColumn] || '').trim();
      
      if (!rawPhone) {
        warnings.push(`Row ${rowNum}: Missing phone number, skipped.`);
        return;
      }

      const normalizedPhone = normalizePhoneNumber(rawPhone);
      
      if (!validatePhoneNumber(normalizedPhone)) {
        warnings.push(`Row ${rowNum}: Invalid phone number format "${rawPhone}", skipped.`);
        return;
      }

      const name = nameColumn ? String(row[nameColumn] || '').trim() : `Recipient ${rowNum - 1}`;
      const region = regionColumn 
        ? String(row[regionColumn] || '').trim().toUpperCase() 
        : detectRegion(normalizedPhone);

      // Collect any additional columns as extra data
      const recipient: Recipient = {
        id: generateId(),
        name: name || `Recipient ${rowNum - 1}`,
        phone_number: normalizedPhone,
        region: region || 'US',
      };

      // Add any extra columns
      headers.forEach(header => {
        if (header !== phoneColumn && header !== nameColumn && header !== regionColumn) {
          recipient[header] = String(row[header] || '');
        }
      });

      data.push(recipient);
    });

    if (data.length === 0) {
      errors.push('No valid recipients found in the file. Please check the data format.');
      return { success: false, data: [], errors, warnings };
    }

    return { success: true, data, errors, warnings };
  } catch (error) {
    errors.push(`Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { success: false, data: [], errors, warnings };
  }
};

export const generateTemplateCSV = (): string => {
  const headers = ['name', 'phone_number', 'region'];
  const sampleData = [
    ['John Doe', '+13838310429', 'US'],
    ['Jane Smith', '+4478381042', 'GB'],
    ['Hans Mueller', '+493838310429', 'DE'],
  ];

  const rows = [headers, ...sampleData];
  return rows.map(row => row.join(',')).join('\n');
};

export const downloadTemplate = () => {
  const csv = generateTemplateCSV();
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'batch_call_template.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};