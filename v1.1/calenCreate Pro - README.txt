================================================================================
CALENCREATE PRO v1.1 - PROFESSIONAL CALENDAR GENERATOR
================================================================================

OVERVIEW
--------
calenCreate Pro is a comprehensive calendar generation tool for Adobe Illustrator
and Photoshop with advanced customization features, holiday management, and 
professional typography/color control.

FILES INCLUDED
--------------
1. calenCreate Pro v1.1.jsx - Main Illustrator version (RECOMMENDED - LATEST)
2. calenCreate Pro v1.0.jsx - Previous Illustrator version
3. calenCreate Pro v1.0_Photoshop.jsx - Photoshop version (simplified)
4. Calendar Perfect Creator Script V4.jsx - Legacy reference script
5. calenCreate Pro - README.txt - This file

INSTALLATION
------------
1. Copy the .jsx files to your Adobe Illustrator Scripts folder:
   - Windows: C:\Program Files\Adobe\Adobe Illustrator [version]\Presets\en_US\Scripts
   - Mac: /Applications/Adobe Illustrator [version]/Presets/en_US/Scripts

2. Restart Illustrator

3. Access via: File > Scripts > calenCreate Pro v1.1

================================================================================
WHAT'S NEW IN V1.1
================================================================================

**BUG FIXES**
  ✓ Fixed checkbox visibility issues (all checkboxes now display properly)
  ✓ Fixed design styles not rendering correctly
  ✓ Fixed font selection scrolling when all system fonts are loaded
  ✓ Fixed holiday date coloring

**NEW FEATURES**
  ✓ Show Week Numbers option with "Wk" column header
  ✓ All 10 design styles from legacy V4 script fully working
  ✓ Single letter day names (S M T W T F S) for cleaner look
  ✓ Weekend day selection (choose Saturday, Sunday, or both)
  ✓ Color preview boxes next to hex input fields
  ✓ Color picker dialog with preset colors and RGB sliders
  ✓ Holiday dates colored by default (list is optional)

**IMPROVED UI**
  ✓ Larger dialog size for better usability
  ✓ Design styles displayed in 2 rows for easy access
  ✓ Day name inputs reorganized with labels
  ✓ Scrollable font list when loading all system fonts

================================================================================
FEATURES
================================================================================

**5-TAB INTERFACE**
  - General: Year, language, RTL support, layout configuration, design styles
  - Day & Month Names: Customize all month and day names
  - Holidays & Events: Import and manage holidays (CSV/TXT support)
  - Typography: Complete font control with case transformations
  - Colors: Hex color customization with preview and color picker

**GENERAL TAB**
  ✓ Year selection
  ✓ Right-to-Left direction for RTL languages
  ✓ Show days from previous/next months
  ✓ Show Week Numbers (NEW in V1.1)
  ✓ Language presets (English, Spanish, German, French, Italian, Portuguese)
  ✓ First day of week selection
  ✓ Weekend day selection - Saturday/Sunday checkboxes (NEW in V1.1)
  ✓ 12-Month layout configuration (columns, rows, spacing)
  ✓ 10 Design styles (expanded in V1.1)

**10 DESIGN STYLES**
  1. Classic - Text only, clean layout
  2. Underline Headers - Simple line under day names
  3. Week Separator - Vertical line separating week numbers
  4. Horizontal Lines - Notebook-style horizontal lines
  5. Full Grid - Complete table with borders
  6. Header Block - Filled background behind day names
  7. Boxed Month - Rounded border around each month
  8. Bubble Dates - Filled circles behind dates
  9. Circle Outlines - Outlined circles around dates
  10. Checkerboard Fill - Alternating filled cells

**DAY & MONTH NAMES TAB**
  ✓ Edit all 12 month names
  ✓ Edit all 7 day names (single letter format)
  ✓ Auto-populate from language preset

**HOLIDAYS & EVENTS TAB**
  ✓ Import holidays from CSV or TXT files
  ✓ Manually edit holiday list
  ✓ Holiday dates automatically colored on calendar
  ✓ Optional holiday list display
  ✓ Holiday list formatting (title, columns, spacing)
  ✓ Holiday date validation with error reporting

**TYPOGRAPHY TAB**
  ✓ Load all system fonts option with scrollable selection
  ✓ Separate controls for:
    - Year Title (font, size, case)
    - Month Titles (font, size, case)
    - Day Names (font, size, case)
    - Dates (font, size)
    - Holiday List Title (font, size, case)
    - Holiday List Text (font, size)
  ✓ Case transformations: Default, UPPERCASE, lowercase
  ✓ Font fallback if font not found

**COLORS TAB**
  ✓ Hex color input for all elements
  ✓ Color preview boxes next to inputs (NEW in V1.1)
  ✓ Click preview to open color picker (NEW in V1.1)
  ✓ Real-time hex validation
  ✓ Colors for:
    - Year Title
    - Month Titles
    - Day Names (regular and weekend)
    - Dates (regular and weekend)
    - Other month days
    - Holidays
    - Holiday list elements

**COLOR PICKER (NEW in V1.1)**
  ✓ Preset color grid for quick selection
  ✓ RGB sliders for fine-tuning
  ✓ Hex code input/output
  ✓ Preview of selected color

**SETTINGS PERSISTENCE**
  ✓ Save as Default: Store settings locally
  ✓ Export Settings: Save to JSON file
  ✓ Import Settings: Load from JSON file
  ✓ Reset Factory Defaults: Restore original settings
  ✓ Settings location: Script folder (calenCreate_DefaultSettings.json)

HOLIDAY FILE FORMATS
--------------------

**CSV Format:**
Date,Event Name
2026-01-05,Vision Board Day
2026-01-27,Typography Tribute Day
2026-02-11,Color Harmony Day

**TXT Format:**
2026-01-05: Vision Board Day
2026-01-27: Typography Tribute Day
2026-02-11: Color Harmony Day

Notes:
- Dates must be in YYYY-MM-DD format
- CSV can have optional header row
- TXT format: date, colon, space, event name
- Import will show errors for invalid dates

HOW TO USE
----------

1. OPEN A DOCUMENT
   - Create a new Illustrator document
   - Or open an existing document

2. RUN THE SCRIPT
   - File > Scripts > calenCreate Pro v1.1

3. CONFIGURE SETTINGS
   - General: Set year, language, layout, design style
   - Day & Month Names: Customize names if desired
   - Holidays: Import or manually enter holidays
   - Typography: Choose fonts and sizes
   - Colors: Set custom colors (hex codes or use color picker)

4. SAVE SETTINGS (Optional)
   - Click "Save as Default" to remember settings
   - Or "Export..." to save as JSON

5. GENERATE CALENDAR
   - Click "Generate Calendar"
   - Calendar will be created on current document

TIPS & TRICKS
-------------

- Use "Live Preview" checkbox to see changes in real-time
- Save your settings before generating if you want to reuse them
- Import holidays once, then save settings to keep them
- Click color preview boxes to open the color picker
- Use single letter day names for a cleaner calendar look
- Enable Show Week Numbers for ISO week tracking
- Select which weekend days to highlight (Sat, Sun, or both)
- For RTL languages, enable "Right-to-Left Direction"
- Show previous month days for a fuller calendar grid
- All 10 design styles work with custom colors and typography

KEYBOARD SHORTCUTS
------------------
- Tab: Navigate between fields
- Enter: Accept and move to next
- Esc: Cancel dialog

TROUBLESHOOTING
---------------

**Script won't run:**
- Make sure Illustrator document is open
- Check script is in correct Scripts folder
- Restart Illustrator after installing

**Checkbox not visible:**
- V1.1 fixes this issue - upgrade to latest version
- If still occurs, try resizing the dialog window

**Font not found:**
- Script will use default font automatically
- Try "Load all system fonts" option
- Check font name spelling (case-sensitive)

**Invalid hex color:**
- Use format: #RRGGBB or #RGB
- Examples: #000000 (black), #FF0000 (red), #F00 (red shorthand)
- Script will use black as fallback for invalid colors
- Use the color picker for easy color selection

**Holiday import errors:**
- Check date format: YYYY-MM-DD
- Ensure dates are valid (e.g., not 2026-02-30)
- Check file encoding (UTF-8 recommended)
- View error report after import

**Preview not working:**
- Preview may be slow with many holidays
- Uncheck "Live Preview" if performance is slow
- Preview uses same layer name, so it replaces itself

**Font dropdown not scrolling:**
- V1.1 uses listbox for scrollable font selection when many fonts loaded

PHOTOSHOP VERSION
-----------------

The Photoshop version (calenCreate Pro v1.0_Photoshop.jsx) has a simplified 
interface due to Photoshop API limitations:

- Simplified UI with basic controls
- Text layers instead of Illustrator text frames
- Limited design style support
- No vector shapes (uses fills instead)

For full features, use the Illustrator version.

SYSTEM REQUIREMENTS
-------------------
- Adobe Illustrator CS6 or later (recommended: CC 2020+)
- Adobe Photoshop CS6 or later (for Photoshop version)
- Windows 7+ or macOS 10.12+
- 2GB RAM minimum
- Screen resolution: 1280x800 or higher

VERSION HISTORY
---------------

v1.1 (Current)
- Fixed checkbox visibility issues
- Added Show Week Numbers option
- All 10 design styles fully working
- Single letter day names (S M T W T F S)
- Weekend day selection (Sat/Sun checkboxes)
- Color preview boxes next to hex inputs
- Color picker dialog with presets and RGB sliders
- Scrollable font list when all fonts loaded
- Holiday dates colored by default
- Larger dialog for better usability

v1.0
- Initial release of calenCreate Pro
- Complete rewrite from Calendar Perfect Creator V4.6
- Added 5-tab interface
- Added holiday management
- Added comprehensive color/typography control
- Added settings persistence
- Added RTL support
- Added previous month days
- Added design styles integration
- Added Photoshop version

CREDITS
-------
Based on Calendar Perfect Creator Script V4.6
Enhanced and redesigned for professional use

LICENSE
-------
This script is provided as-is for personal and commercial use.
No warranty is provided. Use at your own risk.

SUPPORT
-------
For questions, suggestions, or bug reports, please refer to the
documentation or community forums.

================================================================================
END OF README
================================================================================

