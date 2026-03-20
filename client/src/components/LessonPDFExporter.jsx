/**
 * src/components/LessonPDFExporter.jsx
 * ======================================
 * PDF EXPORT COMPONENT - Download Lesson as PDF
 *
 * Exports the full lesson content as a formatted PDF document.
 *
 * Strategy:
 *  1. Render a hidden "print version" of the lesson content in a ref div
 *  2. Use html2canvas to capture the div as a canvas image
 *  3. Use jsPDF to create a PDF and add the canvas image
 *  4. Trigger browser download
 *
 * The hidden div uses print-friendly styles (white bg, dark text)
 * regardless of the current color mode.
 *
 * @param {Object} lesson - The full lesson object with title and content blocks
 */
import React, { useRef, useState } from "react";
import { Button, useToast } from "@chakra-ui/react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

/**
 * LessonPDFExporter
 * -----------------
 * Renders a download button that exports the lesson as PDF.
 *
 * @param {Object} lesson - Lesson object: { title, content, objectives }
 */
const LessonPDFExporter = ({ lesson }) => {
  const [isExporting, setIsExporting] = useState(false);
  const printRef = useRef(null); // Reference to the hidden print container
  const toast = useToast();

  /**
   * handleDownloadPDF
   * -----------------
   * Main PDF export handler.
   *
   * Process:
   *  1. Show the hidden container temporarily
   *  2. Use html2canvas to take a "screenshot" of it
   *  3. Convert screenshot to PDF pages using jsPDF
   *  4. Trigger file download
   *  5. Hide the container again
   */
  const handleDownloadPDF = async () => {
    const element = printRef.current;
    if (!element) return;

    setIsExporting(true);

    try {
      // Show the hidden element for capture
      element.style.display = "block";

      // Wait for images/fonts to load
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Capture the DOM element as a canvas
      const canvas = await html2canvas(element, {
        scale: 2,              // 2x scale for higher resolution (retina-quality)
        useCORS: true,         // Allow cross-origin images (thumbnails etc)
        logging: false,        // Suppress console logs
        backgroundColor: "#ffffff", // White background for print
        windowWidth: 794,      // A4 width in pixels at 96dpi
      });

      // Hide the element again after capture
      element.style.display = "none";

      // Create jsPDF instance (A4 portrait)
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();   // 210mm
      const pdfHeight = pdf.internal.pageSize.getHeight(); // 297mm

      // Calculate image dimensions to fit PDF width
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;
      const margin = 10; // 10mm margin

      // Add first page
      pdf.addImage(
        canvas.toDataURL("image/png"),
        "PNG",
        0,
        position,
        imgWidth,
        imgHeight,
        undefined,
        "FAST" // Compression for smaller file size
      );
      heightLeft -= pdfHeight;

      // Add additional pages if content overflows
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(
          canvas.toDataURL("image/png"),
          "PNG",
          0,
          position,
          imgWidth,
          imgHeight,
          undefined,
          "FAST"
        );
        heightLeft -= pdfHeight;
      }

      // Generate a safe filename from the lesson title
      const safeTitle = (lesson.title || "lesson")
        .replace(/[^a-z0-9]/gi, "-")
        .toLowerCase()
        .slice(0, 50);

      // Trigger download
      pdf.save(`${safeTitle}.pdf`);

      toast({
        title: "📄 PDF downloaded!",
        description: `${lesson.title}.pdf`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error("PDF export failed:", error);
      toast({
        title: "PDF export failed",
        description: error.message || "Please try again",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
      // Ensure hidden element is hidden even on error
      if (printRef.current) {
        printRef.current.style.display = "none";
      }
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * renderPrintContent
   * ------------------
   * Renders the lesson content as clean HTML for PDF capture.
   * Uses print-friendly styles (no dark mode, clean typography).
   */
  const renderPrintContent = () => {
    if (!lesson?.content) return null;

    return lesson.content.map((block, index) => {
      switch (block.type) {
        case "heading":
          return (
            <div key={index} style={{ marginBottom: "12px", marginTop: "20px" }}>
              <h2 style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "#1a202c",
                borderBottom: "2px solid #3182ce",
                paddingBottom: "4px",
                marginBottom: "4px",
              }}>
                {block.text}
              </h2>
            </div>
          );

        case "paragraph":
          return (
            <p key={index} style={{
              fontSize: "14px",
              lineHeight: "1.8",
              color: "#2d3748",
              marginBottom: "12px",
            }}>
              {block.text}
            </p>
          );

        case "code":
          return (
            <div key={index} style={{
              background: "#1a1a2e",
              borderRadius: "6px",
              padding: "12px 16px",
              marginBottom: "12px",
              fontFamily: "Courier New, monospace",
              fontSize: "12px",
              color: "#e2e8f0",
              whiteSpace: "pre-wrap",
              wordBreak: "break-all",
              border: "1px solid #4a5568",
            }}>
              <div style={{ color: "#63b3ed", fontSize: "10px", marginBottom: "6px" }}>
                {block.language || "code"}
              </div>
              {block.text || block.code}
            </div>
          );

        case "mcq":
          return (
            <div key={index} style={{
              background: "#ebf8ff",
              border: "1px solid #bee3f8",
              borderRadius: "6px",
              padding: "12px",
              marginBottom: "12px",
            }}>
              <p style={{ fontWeight: "700", fontSize: "13px", color: "#2b6cb0", marginBottom: "8px" }}>
                Q: {block.question}
              </p>
              {block.options?.map((opt, i) => (
                <div key={i} style={{ fontSize: "12px", color: "#4a5568", marginBottom: "4px", paddingLeft: "8px" }}>
                  {String.fromCharCode(65 + i)}. {opt}
                  {i === block.answer && <span style={{ color: "#38a169", marginLeft: "8px" }}>✓ Correct</span>}
                </div>
              ))}
              {block.explanation && (
                <p style={{ fontSize: "11px", color: "#718096", marginTop: "8px", fontStyle: "italic" }}>
                  💡 {block.explanation}
                </p>
              )}
            </div>
          );

        default:
          return null;
      }
    });
  };

  return (
    <>
      {/* ─── Download Button ──────────────────────────────────────── */}
      <Button
        size="sm"
        colorScheme="green"
        variant="outline"
        isLoading={isExporting}
        loadingText="Exporting..."
        onClick={handleDownloadPDF}
      >
        📄 Download PDF
      </Button>

      {/*
       * Hidden print container:
       * - display="none": Invisible to user
       * - Temporarily shown during html2canvas capture
       * - Uses white background and print-safe styles
       */}
      <div
        ref={printRef}
        style={{
          display: "none",
          position: "fixed",
          top: 0,
          left: 0,
          width: "794px",      // A4 width at 96dpi
          padding: "40px",
          backgroundColor: "#ffffff",
          color: "#1a202c",
          fontFamily: "Arial, sans-serif",
          zIndex: -1,
        }}
      >
        {/* PDF Header */}
        <div style={{ marginBottom: "24px", borderBottom: "3px solid #3182ce", paddingBottom: "16px" }}>
          <div style={{ color: "#3182ce", fontSize: "12px", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            Text-to-Learn | AI-Generated Course
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: "800", color: "#1a202c", margin: 0 }}>
            {lesson.title}
          </h1>
          {lesson.objectives && lesson.objectives.length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#4a5568", marginBottom: "4px" }}>
                🎯 Learning Objectives:
              </div>
              {lesson.objectives.map((obj, i) => (
                <div key={i} style={{ fontSize: "12px", color: "#718096", marginLeft: "8px" }}>
                  • {obj}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PDF Content Blocks */}
        {renderPrintContent()}

        {/* PDF Footer */}
        <div style={{
          marginTop: "32px",
          paddingTop: "12px",
          borderTop: "1px solid #e2e8f0",
          fontSize: "10px",
          color: "#a0aec0",
          textAlign: "center",
        }}>
          Generated by Text-to-Learn · AI-Powered Course Generator · {new Date().toLocaleDateString()}
        </div>
      </div>
    </>
  );
};

export default LessonPDFExporter;
