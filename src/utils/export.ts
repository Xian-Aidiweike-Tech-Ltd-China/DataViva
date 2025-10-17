/**
 * Exports data to CSV file
 * @param options Configuration options for the export
 */
export function exportToCsv(options: {
  filename: string;
  headers: Array<{ label: string; key: string }>;
  data: any[];
  delimiter?: string;
  quoteStrings?: boolean;
}): void {
  const {
    filename = 'export.csv',
    headers = [],
    data = [],
    delimiter = ',',
    quoteStrings = true
  } = options;

  // Process headers
  const headerRow = headers.map(header => {
    const value = header.label || header.key;
    return formatCsvValue(value, delimiter, quoteStrings);
  }).join(delimiter);

  // Process data rows
  const dataRows = data.map(item => {
    return headers.map(header => {
      const value = getNestedValue(item, header.key);
      return formatCsvValue(value, delimiter, quoteStrings);
    }).join(delimiter);
  });

  // Combine header and data rows
  const csvContent = [headerRow, ...dataRows].join('\n');

  // Create and trigger download
  const blob = new Blob([
    // Add BOM for Excel compatibility
    '\uFEFF',
    csvContent
  ], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Formats a value for CSV export
 */
function formatCsvValue(
  value: any,
  delimiter: string,
  quoteStrings: boolean
): string {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return '';
  }

  // Convert to string
  let str = String(value);
  
  // Escape quotes by doubling them
  str = str.replace(/"/g, '""');
  
  // Determine if we need to quote the value
  const needsQuotes = quoteStrings && (
    str.includes(delimiter) ||
    str.includes('\n') ||
    str.includes('\r') ||
    str.includes('"') ||
    str.trim() !== str
  );
  
  return needsQuotes ? `"${str}"` : str;
}

/**
 * Gets a nested property from an object using dot notation
 */
function getNestedValue(obj: any, path: string): any {
  if (!path) return undefined;
  
  return path.split('.').reduce((result, key) => {
    return result !== null && result !== undefined ? result[key] : undefined;
  }, obj);
}

/**
 * Exports data to Excel format (XLSX)
 * Note: This requires the xlsx library to be available
 */
export function exportToExcel(options: {
  filename: string;
  headers: Array<{ label: string; key: string }>;
  data: any[];
  sheetName?: string;
}): void {
  try {
    // @ts-ignore - Dynamic import of xlsx
    const XLSX = window.XLSX;
    
    if (!XLSX) {
      console.error('XLSX library not found. Make sure to include the xlsx library.');
      return;
    }
    
    const { filename = 'export.xlsx', headers = [], data = [], sheetName = 'Sheet1' } = options;
    
    // Prepare the data for XLSX
    const xlsxData = data.map(item => {
      const row: Record<string, any> = {};
      headers.forEach(header => {
        row[header.label || header.key] = getNestedValue(item, header.key);
      });
      return row;
    });
    
    // Create a new workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(xlsxData);
    
    // Add the worksheet to the workbook
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    
    // Generate the file and trigger download
    XLSX.writeFile(wb, filename);
    
  } catch (error) {
    console.error('Error exporting to Excel:', error);
  }
}

/**
 * Exports data to JSON file
 */
export function exportToJson(options: {
  filename: string;
  data: any;
  pretty?: boolean;
}): void {
  const { filename = 'export.json', data, pretty = true } = options;
  
  // Convert data to JSON string
  const jsonString = pretty 
    ? JSON.stringify(data, null, 2)
    : JSON.stringify(data);
  
  // Create and trigger download
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}
