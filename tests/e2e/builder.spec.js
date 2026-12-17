const path = require( 'path' );
const { test, expect } = require( '../../../meta-box/tests/e2e/fixtures' );

test( 'creates a field group', async ( { page } ) => {
	await page.goto( '/wp-admin/post-new.php?post_type=meta-box' );
	await page.getByPlaceholder( 'Please enter the field group title here...' ).fill( 'E2E Builder' );
	await page.getByRole( 'button', { name: '+ Add Field' } ).first().click();
	await page.getByRole( 'dialog', { name: 'Add a new field' } ).getByRole( 'button', { name: 'Text', exact: true } ).click();
	await page.getByRole( 'textbox', { name: /^ID\*/ } ).fill( 'e2e_builder_text' );
	await page.getByRole( 'button', { name: /Save Changes/ } ).click();
	await expect( page.locator( '.components-snackbar' ) ).toContainText( 'Field group is updated.' );

	await page.reload();
	await expect( page.getByText( 'e2e_builder_text' ) ).toBeVisible();
} );

test( 'imports a field group', async ( { page } ) => {
	await page.goto( '/wp-admin/edit.php?post_type=meta-box' );
	await page.getByRole( 'button', { name: 'Import', exact: true } ).click();
	await page.locator( 'input[name="mbb_file"]' ).setInputFiles( path.join( __dirname, 'import.json' ) );
	await page.getByRole( 'button', { name: 'Import', exact: true } ).last().click();
	await expect( page.getByText( 'Imported successfully!' ) ).toBeVisible();

	await page.getByRole( 'link', { name: 'E2E Import', exact: true } ).click();
	// Field types load over REST, slow on a cold site.
	await expect( page.getByText( 'e2e_imported_text' ) ).toBeVisible( { timeout: 15000 } );
} );
