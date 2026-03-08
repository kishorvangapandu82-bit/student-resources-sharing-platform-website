const PDFDocument = require("pdfkit");
const fs = require("fs");

function createReceipt(data){

const file = `receipts/receipt_${Date.now()}.pdf`;

const doc = new PDFDocument();

doc.pipe(fs.createWriteStream(file));

doc.fontSize(20).text("Eco Academic Exchange Receipt");

doc.text(`Buyer: ${data.name}`);
doc.text(`Email: ${data.email}`);
doc.text(`Student ID: ${data.sid}`);
doc.text(`Department: ${data.dept}`);
doc.text(`Payment Method: ${data.payment}`);
doc.text(`Item ID: ${data.item_id}`);

doc.end();

return file;

}

module.exports = createReceipt;