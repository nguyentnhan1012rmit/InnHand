import React, { useRef } from "react";
import { toBlob } from "html-to-image";
import { saveAs } from "file-saver";
import { toast } from "react-toastify";
import InvoiceImagePreview from "./InvoiceImagePreview";

function InvoicePreviewModal({ isOpen, onClose, bill, houseDetails, billingInfo }) {
    const previewRef = useRef();

    if (!isOpen || !bill) return null;

    const handleCopy = async () => {
        if (!previewRef.current) return;
        try {
            const blob = await toBlob(previewRef.current, {
                cacheBust: true,
                pixelRatio: 3,
                backgroundColor: "white"
            });
            await navigator.clipboard.write([
                new ClipboardItem({ [blob.type]: blob })
            ]);
            toast.success("Đã copy ảnh hóa đơn!");
        } catch (error) {
            console.error("Lỗi copy:", error);
            toast.error("Trình duyệt không hỗ trợ copy ảnh này");
        }
    };

    const handleDownload = async () => {
        if (!previewRef.current) return;
        try {
            const blob = await toBlob(previewRef.current, {
                cacheBust: true,
                pixelRatio: 3,
                backgroundColor: "white"
            });
            const fileName = `${houseDetails?.tenNhaTro || 'Nha'}_Phong${bill.soPhong}.png`.replace(/\s+/g, "_");
            saveAs(blob, fileName);
            toast.success("Đã tải ảnh thành công!");
        } catch (error) {
            console.error("Lỗi download:", error);
            toast.error("Lỗi khi tải ảnh");
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
            {/* Container chính */}
            <div className="bg-transparent w-full max-w-4xl h-full flex flex-col">

                {/* Header Bar */}
                <div className="flex justify-between items-center text-white mb-4 px-2">
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-600 p-2 rounded-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold">{houseDetails?.tenNhaTro} - Phòng {bill.soPhong}</h3>
                            <p className="text-sm text-gray-300">Tháng {bill.thang}/{bill.nam}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Nút Action */}
                        <button onClick={handleCopy} className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                            </svg>
                            Copy Ảnh
                        </button>

                        <button onClick={handleDownload} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                            </svg>
                            Tải Ảnh về
                        </button>

                        {/* Close Button */}
                        <button onClick={onClose} className="p-2 ml-4 hover:bg-white/20 rounded-full transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-auto flex items-start justify-center p-4 py-8" onClick={(e) => e.target === e.currentTarget && onClose()}>
                    <div ref={previewRef} className="shadow-2xl mb-8">
                        <InvoiceImagePreview bill={bill} houseName={houseDetails} billingInfo={billingInfo} />
                    </div>
                </div>

            </div>
        </div>
    );
}

export default InvoicePreviewModal;
