import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';
import Item from '../models/Item.js';

const uploadDir = fileURLToPath(new URL('../../uploads/', import.meta.url));
const issueSlipDirectory = path.join(uploadDir, 'issue-slips');
const requestPrintDirectory = path.join(uploadDir, 'request-pick-lists');
const universityLogoPath = fileURLToPath(new URL('../../../frontend/src/assets/logo.png', import.meta.url));

if (!fs.existsSync(issueSlipDirectory)) {
  fs.mkdirSync(issueSlipDirectory, { recursive: true });
}

if (!fs.existsSync(requestPrintDirectory)) {
  fs.mkdirSync(requestPrintDirectory, { recursive: true });
}

const formatNumber = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;

export const generateRequestPickListPDF = async ({ request, clerk }) => {
  if (!request?._id || !request.requestCode) throw new Error('A valid material request is required to generate its pick list.');

  const fileName = `${request._id.toString()}-request-pick-list.pdf`;
  const filePath = path.join(requestPrintDirectory, fileName);
  const pdf = new PDFDocument({ size: 'A4', margin: 40 });
  const stream = fs.createWriteStream(filePath);
  const rows = Array.isArray(request.items) ? request.items : [];
  const generatedAt = new Date();
  const headApprover = request.headApprovedBy || request.responsibleHead;
  const headApproval = request.approvalTrail?.find((entry) => entry.role === 'head' || entry.approver?.role === 'head');
  const headName = headApprover?.name || headApproval?.approver?.name || 'Department Head';
  const headApprovalDate = request.headApprovedAt || headApproval?.approvalDate;
  const qrCode = await QRCode.toBuffer(JSON.stringify({ requestId: request._id.toString(), requestCode: request.requestCode }), { type: 'png', width: 150, margin: 1 });

  await new Promise((resolve, reject) => {
    pdf.on('error', reject);
    stream.on('error', reject);
    stream.on('finish', resolve);
    pdf.pipe(stream);
    if (fs.existsSync(universityLogoPath)) pdf.image(universityLogoPath, 40, 35, { fit: [58, 58] });
    pdf.fontSize(10).text('BAHIR DAR UNIVERSITY', 110, 39, { width: 400, align: 'center' });
    pdf.fontSize(15).text('AUTHORIZED MATERIAL REQUEST FORM', 110, 56, { width: 400, align: 'center' });
    pdf.fontSize(10).text('STORE ISSUE / PICK LIST', 110, 78, { width: 400, align: 'center' });
    pdf.y = 110;
    pdf.fontSize(9)
      .text(`Request number: ${request.requestCode}`)
      .text(`Request date: ${request.requestDate ? new Date(request.requestDate).toLocaleDateString() : new Date(request.createdAt || generatedAt).toLocaleDateString()}`)
      .text(`Requester: ${request.requester?.name || 'Not recorded'}`)
      .text(`Department: ${request.department}`)
      .text(`Required date: ${request.requiredDate ? new Date(request.requiredDate).toLocaleDateString() : 'Not specified'}`)
      .text(`Clerk: ${clerk?.name || 'Clerk'}`)
      .text(`Printing date: ${generatedAt.toLocaleString()}`);
    if (request.purpose || request.justification) {
      pdf.moveDown(0.5).text(`Purpose / justification: ${request.purpose || request.justification}`, { width: 510 });
    }

    pdf.moveDown(0.5)
      .fontSize(9)
      .text(`Department Head approval: ${headName} · ${headApprovalDate ? new Date(headApprovalDate).toLocaleString() : 'Approved'}`)
      .text(`Head comments: ${request.headApprovalComments || headApproval?.comments || 'None'}`, { width: 510 })
      .text(`Property Admin authorization: ${request.authorizedBy?.name || 'Property Admin'} · ${request.authorizedAt ? new Date(request.authorizedAt).toLocaleString() : 'Authorized'}`)
      .text(`Authorization comments: ${request.authorizationComments || 'None'}`, { width: 510 });

    pdf.moveDown().fontSize(9).text('Item', 40, undefined, { continued: true, width: 220 })
      .text('Code', { continued: true, width: 90 })
      .text('Unit', { continued: true, width: 70 })
      .text('Approved quantity', { align: 'right' });
    pdf.moveTo(40, pdf.y + 4).lineTo(555, pdf.y + 4).stroke();
    pdf.moveDown(0.6);
    rows.forEach((line) => {
      const item = line.item || {};
      pdf.fontSize(9).text(item.name || 'Material', 40, undefined, { continued: true, width: 220 })
        .text(item.code || '-', { continued: true, width: 90 })
        .text(item.unit || '-', { continued: true, width: 70 })
        .text(String(line.approvedQuantity ?? line.requestedQuantity ?? 0), { align: 'right' });
      pdf.moveDown(0.35);
    });

    if (pdf.y > 650) pdf.addPage();
    pdf.moveDown();
    const signatureY = pdf.y + 8;
    const signatureLines = [
      `Department Head signature: ${headName} __________________________`,
      `Property Admin signature: ${request.authorizedBy?.name || 'Authorized Property Admin'} __________________`,
      `Clerk signature: ${clerk?.name || 'Clerk'} __________________________`,
      'Storekeeper signature: ______________________________    Date: ______________',
      'Requester signature: ________________________________    Date: ______________',
    ];
    signatureLines.forEach((line, index) => pdf.fontSize(8).text(line, 40, signatureY + index * 18, { width: 420 }));
    pdf.image(qrCode, 480, signatureY + 3, { width: 64, height: 64 });
    pdf.fontSize(7).text('Scan to identify request', 470, signatureY + 69, { width: 84, align: 'center' });
    pdf.y = signatureY + 105;
    pdf.end();
  });

  return {
    filePath,
    fileName,
    fileType: 'application/pdf',
    fileSize: fs.statSync(filePath).size,
    metadata: {
      type: 'request_pick_list',
      format: 'bdu_request_pick_list_v1',
      requestId: request._id,
      requestCode: request.requestCode,
      preparedBy: clerk?._id || null,
      preparedAt: generatedAt.toISOString(),
    },
  };
};

export const generateIssueSlapPDF = async ({ transaction, request, requester, storekeeper, clerk, assetRecords = [] }) => {
  if (!transaction || !request) throw new Error('A valid transaction and request are required to generate the issue slip.');

  const requestItems = Array.isArray(request.items) ? request.items : [];
  const itemIds = requestItems.map((line) => line.item?._id || line.item).filter(Boolean);
  const itemRecords = await Item.find({ _id: { $in: itemIds } }).select('name code materialType').lean();
  const itemById = new Map(itemRecords.map((item) => [item._id.toString(), item]));
  const resolveItem = (line) => line.item?.name ? line.item : itemById.get(line.item?.toString()) || {};
  const transactionNumber = transaction.transactionNumber || transaction.documentNumber || `TRX-${Date.now()}`;
  const requestCode = request.requestCode || 'REQ-N/A';
  const generatedAt = new Date();
  const fileName = `${transaction.documentNumber || transaction.transactionNumber || requestCode}-storekeeper-receipt.pdf`;
  const filePath = path.join(issueSlipDirectory, fileName);
  const isFixedAssetTransfer = request.requestType === 'Fixed asset transfer' || assetRecords.length > 0;

  const pdf = new PDFDocument({ size: 'A4', margin: 40 });
  const stream = fs.createWriteStream(filePath);

  await new Promise((resolve, reject) => {
    pdf.on('error', reject);
    stream.on('error', reject);
    stream.on('finish', resolve);

    pdf.pipe(stream);
    const left = 40;
    const right = 555;
    const line = (y) => pdf.moveTo(left, y).lineTo(right, y).strokeColor('#7f8c8d').stroke();
    const rowHeight = 25;
    const columns = [left, 95, 245, 315, 375, 455, right];
    if (isFixedAssetTransfer) {
      pdf.fontSize(9).text('THE FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA', left, 42, { align: 'center', width: right - left });
      pdf.fontSize(11).text('Bahir Dar University', left, 57, { align: 'center', width: right - left });
      pdf.fontSize(10).text('Fixed Asset Internal Transfer Form', left, 75, { align: 'center', width: right - left });
      pdf.fontSize(8).text(`From Employee Name: ${request.sourceEmployeeName || 'Main Store'}`, left, 105);
      pdf.text(`From Employee ID: ${request.sourceEmployeeId || '-'}`, left, 120);
      pdf.text(`To: ${requester?.name || '-'}`, 330, 105);
      pdf.text(`To Employee ID: ${requester?.employeeId || '-'}`, 330, 120);
      pdf.text(`Model #: ${requestCode}`, 330, 150);
      pdf.text(`Department: ${requester?.department || request.department || '-'}`, left, 135);
      pdf.text(`Transfer Date: ${generatedAt.toLocaleDateString()}`, 330, 135);
      let assetTableTop = 160;
      const assetColumns = [left, 65, 185, 255, 320, 360, 405, 455, right];
      line(assetTableTop);
      ['S/No.', 'Description', 'Tag Number', 'Serial / Chassis Number', 'UOM', 'Unit', 'Orig. Cost', 'Book Value'].forEach((heading, index) => pdf.fontSize(7).text(heading, assetColumns[index] + 2, assetTableTop + 7, { width: assetColumns[index + 1] - assetColumns[index] - 4, align: 'center' }));
      line(assetTableTop + rowHeight);
      const transferRows = assetRecords.length ? assetRecords : requestItems.map((lineItem) => ({ assetTag: '-', serialNumber: '-', item: lineItem.item }));
      transferRows.forEach((asset, index) => {
        const item = asset.item?.name ? asset.item : resolveItem({ item: asset.item });
        const values = [index + 1, item.name || 'Fixed asset', asset.assetTag || '-', asset.serialNumber || '-', item.unit || 'piece', '1', '-', '-'];
        const y = assetTableTop + rowHeight + index * rowHeight;
        values.forEach((value, valueIndex) => pdf.fontSize(7).text(String(value), assetColumns[valueIndex] + 2, y + 7, { width: assetColumns[valueIndex + 1] - assetColumns[valueIndex] - 4, align: 'center', ellipsis: true }));
        line(y + rowHeight);
      });
      const transferFooter = assetTableTop + rowHeight + Math.max(transferRows.length, 1) * rowHeight + 25;
      pdf.fontSize(8).text(`Reason / Remark: ${request.justification || request.purpose || 'University asset transfer'}`, left, transferFooter, { width: right - left });
      pdf.text(`Requester: ${requester?.name || 'Not recorded'}`, left, transferFooter + 35);
      pdf.text(`Storekeeper: ${storekeeper?.name || 'Not recorded'}`, 330, transferFooter + 35);
      pdf.text('Requester Signature: __________________', left, transferFooter + 62);
      pdf.text('Storekeeper Signature: _______________', 330, transferFooter + 62);
      pdf.text(`Generated by BDU Smart Store | Request ${requestCode}`, left, transferFooter + 95);
      pdf.end();
      return;
    }
    pdf.fontSize(9).text('THE FEDERAL DEMOCRATIC REPUBLIC OF ETHIOPIA', left, 42, { align: 'center', width: right - left });
    pdf.fontSize(11).text('Bahir Dar University', left, 57, { align: 'center', width: right - left });
    pdf.fontSize(10).text('Property Administration Executive Directorate', left, 72, { align: 'center', width: right - left });
    pdf.fontSize(10).text('BDU SMART STORE', left, 87, { align: 'center', width: right - left });
    pdf.fontSize(14).text('STOREKEEPER ASSET RECEIPT', left, 112, { align: 'center', width: right - left, underline: true });
    pdf.fontSize(9).text(`Issue Code: ${transaction.documentNumber || transactionNumber}`, left, 140);
    pdf.text(`Model 20 Number: ${transactionNumber}`, 330, 140);
    pdf.text(`Date Requested: ${request.requestDate ? new Date(request.requestDate).toLocaleDateString() : '-'}`, left, 155);
    pdf.text(`Date Received: ${generatedAt.toLocaleDateString()}`, 330, 155);
    pdf.text(`Transaction Type: ${assetRecords.length ? 'Asset Issue' : 'Material Issue'}`, left, 170);
    pdf.text(`Department: ${request.department || 'Unassigned'}`, 330, 170);

    let tableTop = 198;
    line(tableTop);
    ['Item Code', 'Item Description', 'UOM', 'Quantity', 'Date Received', 'Remark'].forEach((heading, index) => {
      pdf.fontSize(8).text(heading, columns[index] + 3, tableTop + 7, { width: columns[index + 1] - columns[index] - 6, align: 'center' });
    });
    line(tableTop + rowHeight);
    const receiptRows = requestItems.flatMap((lineItem, index) => {
      const item = resolveItem(lineItem);
      const assets = assetRecords.filter((asset) => asset.item?.toString() === (lineItem.item?._id || lineItem.item)?.toString());
      return assets.length ? assets.map((asset) => [asset.assetTag || item.code || '-', `${item.name || 'Item'}${asset.serialNumber ? ` / ${asset.serialNumber}` : ''}`, item.unit || 'piece', '1', generatedAt.toLocaleDateString(), 'Issued by Storekeeper']) : [[item.code || '-', item.name || 'Item', item.unit || '-', formatNumber(lineItem.issuedQuantity ?? lineItem.approvedQuantity ?? lineItem.requestedQuantity), generatedAt.toLocaleDateString(), 'Issued by Storekeeper']];
    });
    receiptRows.forEach((values, rowIndex) => {
      const y = tableTop + rowHeight + rowIndex * rowHeight;
      values.forEach((value, index) => pdf.fontSize(7.5).text(String(value), columns[index] + 3, y + 7, { width: columns[index + 1] - columns[index] - 6, align: 'center', ellipsis: true }));
      line(y + rowHeight);
    });
    const footerTop = tableTop + rowHeight + Math.max(receiptRows.length, 1) * rowHeight + 30;
    pdf.fontSize(9).text(`Requester / Receiver: ${requester?.name || 'Not recorded'}`, left, footerTop);
    pdf.text(`Storekeeper: ${storekeeper?.name || 'Not recorded'}`, left, footerTop + 22);
    pdf.text(`Requester / Receiver: ${requester?.name || 'Not recorded'}`, left, footerTop);
    pdf.text(`Storekeeper: ${storekeeper?.name || 'Not recorded'}`, 330, footerTop);
    pdf.text('Requester Signature: __________________', left, footerTop + 52);
    pdf.text('Storekeeper Signature: _______________', 330, footerTop + 52);
    pdf.fontSize(8).text(`Generated by BDU Smart Store | Request ${requestCode} | ${generatedAt.toISOString()}`, left, footerTop + 82);
    pdf.end();
  });

  const fileSize = fs.statSync(filePath).size;
  return {
    filePath,
    fileName,
    fileType: 'application/pdf',
    fileSize,
    metadata: {
      type: 'issue_slip',
      format: isFixedAssetTransfer ? 'bdu_fixed_asset_transfer_v1' : 'bdu_storekeeper_receipt_v2',
      requestId: request._id,
      requestCode,
      transactionId: transaction._id,
      transactionNumber,
      documentNumber: transaction.documentNumber || transaction.transactionNumber,
      generatedAt: generatedAt.toISOString(),
      department: request.department,
      requesterName: requester?.name || '',
      requesterEmail: requester?.email || '',
      requesterId: requester?._id || null,
      storekeeperName: storekeeper?.name || '',
      storekeeperId: storekeeper?._id || null,
      clerkName: clerk?.name || '',
      clerkId: clerk?._id || null,
      items: requestItems.map((line) => ({
        itemId: resolveItem(line)._id || line.item || null,
        itemName: resolveItem(line).name || 'Item',
        itemCode: resolveItem(line).code || 'N/A',
        requestedQuantity: formatNumber(line.requestedQuantity || 0),
        approvedQuantity: formatNumber(line.approvedQuantity ?? line.requestedQuantity ?? 0),
        issuedQuantity: formatNumber(line.issuedQuantity ?? 0),
      })),
      assetInfo: assetRecords.map((asset) => ({
        assetId: asset._id,
        assetTag: asset.assetTag || null,
        serialNumber: asset.serialNumber || null,
        status: asset.status || null,
      })),
    },
  };
};

export default { generateIssueSlapPDF, generateRequestPickListPDF };
